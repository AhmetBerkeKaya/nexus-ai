import { generateText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { listFiles, readFile } from './drive.service';
import { searchSimilar } from './vector.service';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY!,
});

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
}

const READABLE_TYPES = [
  'application/vnd.google-apps.document',
  'application/vnd.google-apps.spreadsheet',
  'text/plain',
  'text/csv',
];

export async function getReadableFiles(folderId?: string): Promise<DriveFile[]> {
  const files = await listFiles(folderId);
  return (files as any[]).filter(f =>
    READABLE_TYPES.includes(f.mimeType)
  ).map(f => ({ id: f.id, name: f.name, mimeType: f.mimeType }));
}

// Eski yöntem — hala Drive Chat için kullanılıyor
export async function chatWithDriveContext(
  question: string,
  fileIds: string[],
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<string> {
  const fileContents: string[] = [];

  for (const fileId of fileIds) {
    try {
      const content = await readFile(fileId);
      const files = await listFiles();
      const file = (files as any[]).find(f => f.id === fileId);
      const name = file?.name || fileId;
      fileContents.push(`=== DOSYA: ${name} ===\n${content.substring(0, 8000)}`);
    } catch (err) {
      console.error(`Dosya okunamadı: ${fileId}`, err);
    }
  }

  const context = fileContents.length > 0
    ? `Aşağıdaki Google Drive dosyaları sana sağlandı:\n\n${fileContents.join('\n\n')}`
    : 'Hiçbir dosya seçilmedi.';

  const systemPrompt = `Sen Nexus AI'sın — kullanıcının Google Drive dosyalarını analiz eden zeki bir asistan.

${context}

Kurallar:
- Sadece sağlanan dosyalardaki bilgilere dayanarak cevap ver
- Türkçe veya kullanıcının dilinde cevap ver`;

  const messages = [
    ...conversationHistory,
    { role: 'user' as const, content: question }
  ];

  const { text } = await generateText({
    model: google('gemini-2.5-flash'),
    system: systemPrompt,
    messages,
  });

  return text;
}

// Yeni yöntem — Vektör tabanlı, token tasarruflu
export async function chatWithVectorContext(
  question: string,
  projectId: string,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = [],
  fileIds?: string[]
): Promise<{ answer: string; chunksUsed: number; tokensEstimated: number }> {

  // Vektör araması — sadece ilgili chunk'ları getir
  const relevantChunks = searchSimilar(projectId, question, 5, fileIds);

  let context = '';
  if (relevantChunks.length > 0) {
    context = relevantChunks
      .map(c => `[${c.fileName} — alaka: ${(c.score * 100).toFixed(0)}%]\n${c.text}`)
      .join('\n\n---\n\n');
  }

  const tokensEstimated = relevantChunks.reduce((s, c) => s + c.text.split(' ').length, 0);

  const systemPrompt = context
    ? `Sen Nexus AI'sın. Proje dökümanlarından bulunan ilgili bölümler:

${context}

Sadece bu bilgilere dayanarak cevap ver. Türkçe cevap ver.`
    : `Sen Nexus AI'sın. Henüz bu proje için indekslenmiş döküman bulunamadı.`;

  const { text } = await generateText({
    model: google('gemini-2.5-flash'),
    system: systemPrompt,
    messages: [
      ...conversationHistory.slice(-6), // Son 6 mesaj
      { role: 'user' as const, content: question }
    ],
  });

  return {
    answer: text,
    chunksUsed: relevantChunks.length,
    tokensEstimated,
  };
}