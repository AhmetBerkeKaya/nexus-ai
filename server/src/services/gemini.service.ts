import { generateText, streamText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface GeminiResponse {
  text: string;
  model: string;
}

export async function chatWithGemini(
  messages: ChatMessage[],
  systemPrompt?: string
): Promise<GeminiResponse> {
  const { text } = await generateText({
    model: google('gemini-2.5-flash'),
    messages,
    system: systemPrompt || 'You are Nexus AI, a helpful assistant.',
  });

  return { text, model: 'gemini-2.5-flash' };
}

export async function generateWithGemini(prompt: string): Promise<string> {
  const { text } = await generateText({
    model: google('gemini-2.5-flash'),
    messages: [{ role: 'user', content: prompt }],
  });
  return text;
}

export { google, streamText };