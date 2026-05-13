import { Router, Request, Response } from 'express';
import {
  createProject, getProjects, getProject, deleteProject,
  addFileToProject, getProjectFiles, removeFileFromProject, saveFileSummary,
  createSession, getSessions, getSession, deleteSession,
  addMessage, getMessages, updateSessionTitle,
} from '../services/db.service';
import { readFile } from '../services/drive.service';
import { generateWithGemini } from '../services/gemini.service';
import { indexDocument, removeFromIndex, getIndexStats } from '../services/vector.service';
import { chatWithVectorContext } from '../services/notebook.service';

const router = Router();

// ─── PROJECTS ───────────────────────────────────────────
router.get('/', (req, res) => {
  res.json({ success: true, projects: getProjects() });
});

router.post('/', (req: Request, res: Response) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const project = createProject(name, description);
  res.json({ success: true, project });
});

router.get('/:id', (req, res) => {
  const project = getProject(req.params.id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  const files = getProjectFiles(req.params.id);
  res.json({ success: true, project, files });
});

router.delete('/:id', (req, res) => {
  deleteProject(req.params.id);
  res.json({ success: true });
});

router.post('/:id/files', async (req: Request, res: Response) => {
  const { fileId, fileName, mimeType } = req.body;
  if (!fileId || !fileName) return res.status(400).json({ error: 'fileId and fileName required' });

  addFileToProject(req.params.id, fileId, fileName, mimeType);

  try {
    const content = await readFile(fileId);

    // 1. Özet üret (mevcut)
    const summary = await generateWithGemini(
      `Aşağıdaki dosyayı analiz et ve kapsamlı bir özet çıkar.\n\nDosya: ${fileName}\n\nİçerik:\n${content.substring(0, 15000)}\n\nKapsamlı özet:`
    );
    saveFileSummary(req.params.id, fileId, summary);

    // 2. Vektör indexle (YENİ)
    const chunkCount = indexDocument(req.params.id, fileId, fileName, content);

    res.json({
      success: true,
      message: 'Dosya tarandı, özetlendi ve indexlendi',
      summaryLength: summary.length,
      chunkCount,
    });
  } catch (err: any) {
    res.json({ success: true, message: 'Dosya eklendi (işlem hatası)', error: err.message });
  }
});

// Dosya kaldır — vektörden de sil
router.delete('/:id/files/:fileId', (req, res) => {
  removeFileFromProject(req.params.id, req.params.fileId);
  removeFromIndex(req.params.id, req.params.fileId);
  res.json({ success: true });
});

// Index stats endpoint ekle
router.get('/:id/stats', (req, res) => {
  const stats = getIndexStats(req.params.id);
  res.json({ success: true, stats });
});

// ─── CHAT SESSIONS ───────────────────────────────────────
router.get('/:id/sessions', (req, res) => {
  const sessions = getSessions(req.params.id);
  res.json({ success: true, sessions });
});

router.post('/:id/sessions', (req: Request, res: Response) => {
  const { mode, title } = req.body;
  const session = createSession(mode || 'notebook', req.params.id, title);
  res.json({ success: true, session });
});

// ─── MESSAGES ────────────────────────────────────────────
router.get('/sessions/:sessionId/messages', (req, res) => {
  const messages = getMessages(req.params.sessionId);
  res.json({ success: true, messages });
});

router.post('/sessions/:sessionId/chat', async (req: Request, res: Response) => {
  try {
    const { question } = req.body;
    const session = getSession(req.params.sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Mesajı kaydet
    addMessage(req.params.sessionId, 'user', question);

    // Proje dosyalarının özetlerini al
    let context = '';
    if (session.project_id) {
      const files = getProjectFiles(session.project_id);
      const summaries = files.filter(f => f.summary);
      if (summaries.length > 0) {
        context = summaries.map((f: any) =>
          `=== ${f.file_name} ===\n${f.summary}`
        ).join('\n\n');
      }
    }

    // Geçmiş mesajları al
    const history = getMessages(req.params.sessionId).slice(-10);

    const { generateText } = await import('ai');
    const { createGoogleGenerativeAI } = await import('@ai-sdk/google');
    const google = createGoogleGenerativeAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY! });

    const systemPrompt = context
      ? `Sen Nexus AI'sın. Aşağıdaki proje dosyalarının özetlerine dayanarak soruları yanıtla:\n\n${context}`
      : `Sen Nexus AI'sın, yardımcı bir asistan.`;

    const messages = history.slice(0, -1).map((m: any) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    // Şununla değiştir:
    const { answer, chunksUsed, tokensEstimated } = await chatWithVectorContext(
      question,
      session.project_id,
      history.slice(0, -1).map((m: any) => ({ role: m.role, content: m.content })),
    );
    addMessage(req.params.sessionId, 'assistant', answer);
    if (history.length <= 1) updateSessionTitle(req.params.sessionId, question.substring(0, 50));

    res.json({
      success: true,
      answer,
      meta: { chunksUsed, tokensEstimated }
    });

    // İlk mesajsa session başlığını güncelle
    if (history.length <= 1) {
      updateSessionTitle(req.params.sessionId, question.substring(0, 50));
    }

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Standalone session (proje olmadan)
router.post('/sessions/create', (req: Request, res: Response) => {
  const { mode } = req.body;
  const session = createSession(mode || 'general');
  res.json({ success: true, session });
});

router.get('/sessions/list/all', (req, res) => {
  const sessions = getSessions();
  res.json({ success: true, sessions });
});

router.delete('/sessions/:sessionId', (req, res) => {
  deleteSession(req.params.sessionId);
  res.json({ success: true });
});

export default router;