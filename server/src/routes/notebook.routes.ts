import { Router, Request, Response } from 'express';
import { getReadableFiles, chatWithDriveContext } from '../services/notebook.service';
import { isAuthenticated } from '../services/drive.service';

const router = Router();

// Auth kontrol middleware
function requireAuth(req: Request, res: Response, next: Function) {
  if (!isAuthenticated()) {
    return res.status(401).json({ 
      error: 'Google Drive bağlı değil',
      authUrl: '/api/drive/auth' 
    });
  }
  next();
}

// Okunabilir dosyaları listele
router.get('/files', requireAuth, async (req: Request, res: Response) => {
  try {
    const folderId = req.query.folderId as string | undefined;
    const files = await getReadableFiles(folderId);
    res.json({ success: true, files });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Drive dosyalarıyla sohbet
router.post('/chat', requireAuth, async (req: Request, res: Response) => {
  try {
    const { question, fileIds, history } = req.body;

    if (!question) {
      return res.status(400).json({ error: 'question required' });
    }

    if (!fileIds || fileIds.length === 0) {
      return res.status(400).json({ error: 'En az bir dosya seçin' });
    }

    const answer = await chatWithDriveContext(question, fileIds, history || []);

    res.json({
      success: true,
      answer,
      filesUsed: fileIds.length,
      timestamp: new Date().toISOString(),
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;