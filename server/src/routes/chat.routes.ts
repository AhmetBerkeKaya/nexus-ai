import { Router, Request, Response } from 'express';
import { chatWithGemini, google, streamText, ChatMessage } from '../services/gemini.service';

const router = Router();

router.post('/gemini', async (req: Request, res: Response) => {
  try {
    const { messages, systemPrompt, projectId } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages array required' });
    }

    const result = await chatWithGemini(messages as ChatMessage[], systemPrompt);

    res.json({
      success: true,
      reply: result.text,
      model: result.model,
      projectId: projectId || null,
      timestamp: new Date().toISOString(),
    });

  } catch (error: any) {
    console.error('Gemini chat error:', error);
    res.status(500).json({ error: 'Gemini API error', details: error.message });
  }
});

router.post('/gemini/stream', async (req: Request, res: Response) => {
  try {
    const { messages, systemPrompt } = req.body;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const result = streamText({
      model: google('gemini-2.0-flash'),
      messages,
      system: systemPrompt || 'You are Nexus AI, a helpful assistant.',
    });

    for await (const chunk of (await result).textStream) {
      res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
    }

    res.write('data: [DONE]\n\n');
    res.end();

  } catch (error: any) {
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

export default router;