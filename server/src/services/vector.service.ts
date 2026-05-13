import path from 'path';
import fs from 'fs';

const VECTOR_DIR = path.join(__dirname, '../../vector_store');
if (!fs.existsSync(VECTOR_DIR)) fs.mkdirSync(VECTOR_DIR, { recursive: true });

// Basit in-memory + dosya tabanlı vektör store
// Her proje için ayrı index

interface VectorEntry {
  id: string;
  projectId: string;
  fileId: string;
  fileName: string;
  chunkIndex: number;
  text: string;
  embedding: number[];
}

function getIndexPath(projectId: string): string {
  return path.join(VECTOR_DIR, `${projectId}.json`);
}

function loadIndex(projectId: string): VectorEntry[] {
  const p = getIndexPath(projectId);
  if (!fs.existsSync(p)) return [];
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}

function saveIndex(projectId: string, entries: VectorEntry[]): void {
  fs.writeFileSync(getIndexPath(projectId), JSON.stringify(entries));
}

// Basit embedding — TF-IDF benzeri keyword vektörü
// Production'da Gemini embedding API kullanacağız
function simpleEmbed(text: string): number[] {
  const words = text.toLowerCase().split(/\s+/);
  const freq: Record<string, number> = {};
  words.forEach(w => { freq[w] = (freq[w] || 0) + 1; });
  // 128 boyutlu vektör — hash tabanlı
  const vec = new Array(128).fill(0);
  Object.entries(freq).forEach(([word, count]) => {
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = (hash * 31 + word.charCodeAt(i)) % 128;
    }
    vec[Math.abs(hash)] += count;
  });
  // Normalize
  const mag = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map(v => v / mag);
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB) || 1);
}

// Metni chunk'lara böl
export function chunkText(text: string, chunkSize = 800, overlap = 100): string[] {
  const words = text.split(/\s+/);
  const chunks: string[] = [];
  let i = 0;
  while (i < words.length) {
    chunks.push(words.slice(i, i + chunkSize).join(' '));
    i += chunkSize - overlap;
  }
  return chunks.filter(c => c.trim().length > 50);
}

// Dosyayı index'e ekle
export function indexDocument(
  projectId: string,
  fileId: string,
  fileName: string,
  content: string
): number {
  const chunks = chunkText(content);
  const existing = loadIndex(projectId).filter(e => e.fileId !== fileId);
  
  const newEntries: VectorEntry[] = chunks.map((chunk, i) => ({
    id: `${fileId}_${i}`,
    projectId,
    fileId,
    fileName,
    chunkIndex: i,
    text: chunk,
    embedding: simpleEmbed(chunk),
  }));

  saveIndex(projectId, [...existing, ...newEntries]);
  return newEntries.length;
}

// Soru için en alakalı chunk'ları bul
export function searchSimilar(
  projectId: string,
  query: string,
  topK = 5,
  fileIds?: string[]
): { text: string; fileName: string; score: number }[] {
  const index = loadIndex(projectId);
  if (index.length === 0) return [];

  const queryVec = simpleEmbed(query);
  
  let entries = index;
  if (fileIds && fileIds.length > 0) {
    entries = index.filter(e => fileIds.includes(e.fileId));
  }

  const scored = entries.map(e => ({
    text: e.text,
    fileName: e.fileName,
    score: cosineSimilarity(queryVec, e.embedding),
  }));

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

// Dosyayı index'ten kaldır
export function removeFromIndex(projectId: string, fileId: string): void {
  const existing = loadIndex(projectId).filter(e => e.fileId !== fileId);
  saveIndex(projectId, existing);
}

// Index istatistikleri
export function getIndexStats(projectId: string) {
  const index = loadIndex(projectId);
  const files = [...new Set(index.map(e => e.fileId))];
  return {
    totalChunks: index.length,
    totalFiles: files.length,
    estimatedTokensSaved: index.length * 600, // ortalama chunk başına 600 token
  };
}