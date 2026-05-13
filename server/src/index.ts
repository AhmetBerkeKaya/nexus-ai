import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import chatRoutes from './routes/chat.routes';
import driveRoutes from './routes/drive.routes'; 
import notebookRoutes from './routes/notebook.routes';
import projectRoutes from './routes/project.routes';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: ['http://localhost:3000'],
  credentials: true,
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Nexus AI Server running',
    timestamp: new Date().toISOString()
  });
});
app.get('/debug-env', (req, res) => {
  res.json({
    clientId: process.env.GOOGLE_CLIENT_ID ? process.env.GOOGLE_CLIENT_ID.substring(0, 20) + '...' : 'MISSING',
    redirectUri: process.env.GOOGLE_REDIRECT_URI || 'MISSING',
    geminiKey: process.env.GEMINI_API_KEY ? 'SET' : 'MISSING',
  });
});


// Routes
app.use('/api/chat', chatRoutes);
app.use('/api/drive', driveRoutes);  
app.use('/api/notebook', notebookRoutes);
app.use('/api/projects', projectRoutes);

app.listen(PORT, () => {
  console.log(`✅ Nexus AI Server running on http://localhost:${PORT}`);
  console.log(`🤖 Gemini API: ${process.env.GEMINI_API_KEY ? '✅ Connected' : '❌ Missing key'}`);
});

export default app;