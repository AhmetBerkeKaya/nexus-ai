import { Router, Request, Response } from 'express';
import { getAuthUrl, setTokens, listFiles, readFile, createFile } from '../services/drive.service';

const router = Router();

// Google OAuth başlat
router.get('/auth', (req: Request, res: Response) => {
  const url = getAuthUrl();
  res.json({ authUrl: url });
});

// OAuth callback
router.get('/callback', async (req: Request, res: Response) => {
  try {
    const code = req.query.code as string;
    if (!code) return res.status(400).json({ error: 'No code provided' });

    const tokens = await setTokens(code);
    res.json({ success: true, message: 'Google Drive bağlandı!', tokens });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Dosyaları listele
router.get('/files', async (req: Request, res: Response) => {
  try {
    const folderId = req.query.folderId as string | undefined;
    const files = await listFiles(folderId);
    res.json({ success: true, files, count: files.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Dosya oku
router.get('/files/:fileId/read', async (req: Request, res: Response) => {
  try {
    const content = await readFile(req.params.fileId);
    res.json({ success: true, content });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Dosya oluştur
router.post('/files', async (req: Request, res: Response) => {
  try {
    const { name, content, folderId } = req.body;
    if (!name || !content) return res.status(400).json({ error: 'name and content required' });

    const file = await createFile(name, content, folderId);
    res.json({ success: true, file });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;