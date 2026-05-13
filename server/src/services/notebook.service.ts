import { generateText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { listFiles, readFile } from './drive.service';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY!,
});

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
}

// Okunabilir dosya türleri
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
  ).map(f => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType,
  }));
}

export async function chatWithDriveContext(
  question: string,
  fileIds: string[],
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<string> {
  
  // Seçili dosyaları oku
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
- Dosyada olmayan bir bilgiyi uydurmaSürekli
- Türkçe veya kullanıcının dilinde cevap ver
- Net, anlaşılır ve yardımcı ol`;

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