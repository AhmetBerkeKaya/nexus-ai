import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(__dirname, '../../nexus.db');
const db = new Database(DB_PATH);

// Tabloları oluştur
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS project_files (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    file_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    summary TEXT,
    scanned_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chat_sessions (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    title TEXT DEFAULT 'Yeni Sohbet',
    mode TEXT DEFAULT 'general',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
  );
`);

function cuid(): string {
  return 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ─── PROJECTS ───────────────────────────────────────────
export function createProject(name: string, description?: string) {
  const id = cuid();
  db.prepare(`INSERT INTO projects (id, name, description) VALUES (?, ?, ?)`).run(id, name, description || null);
  return getProject(id)!;
}

export function getProjects() {
  return db.prepare(`SELECT * FROM projects ORDER BY created_at DESC`).all();
}

export function getProject(id: string) {
  return db.prepare(`SELECT * FROM projects WHERE id = ?`).get(id) as any;
}

export function deleteProject(id: string) {
  db.prepare(`DELETE FROM projects WHERE id = ?`).run(id);
}

// ─── PROJECT FILES ───────────────────────────────────────
export function addFileToProject(projectId: string, fileId: string, fileName: string, mimeType: string) {
  const existing = db.prepare(`SELECT id FROM project_files WHERE project_id = ? AND file_id = ?`).get(projectId, fileId);
  if (existing) return existing;
  const id = cuid();
  db.prepare(`INSERT INTO project_files (id, project_id, file_id, file_name, mime_type) VALUES (?, ?, ?, ?, ?)`)
    .run(id, projectId, fileId, fileName, mimeType);
  return { id };
}

export function saveFileSummary(projectId: string, fileId: string, summary: string) {
  db.prepare(`UPDATE project_files SET summary = ?, scanned_at = datetime('now') WHERE project_id = ? AND file_id = ?`)
    .run(summary, projectId, fileId);
}

export function getProjectFiles(projectId: string) {
  return db.prepare(`SELECT * FROM project_files WHERE project_id = ?`).all(projectId) as any[];
}

export function removeFileFromProject(projectId: string, fileId: string) {
  db.prepare(`DELETE FROM project_files WHERE project_id = ? AND file_id = ?`).run(projectId, fileId);
}

// ─── CHAT SESSIONS ───────────────────────────────────────
export function createSession(mode: string, projectId?: string, title?: string) {
  const id = cuid();
  db.prepare(`INSERT INTO chat_sessions (id, project_id, mode, title) VALUES (?, ?, ?, ?)`)
    .run(id, projectId || null, mode, title || 'Yeni Sohbet');
  return getSession(id)!;
}

export function getSessions(projectId?: string) {
  if (projectId) {
    return db.prepare(`SELECT * FROM chat_sessions WHERE project_id = ? ORDER BY updated_at DESC`).all(projectId);
  }
  return db.prepare(`SELECT * FROM chat_sessions ORDER BY updated_at DESC LIMIT 50`).all();
}

export function getSession(id: string) {
  return db.prepare(`SELECT * FROM chat_sessions WHERE id = ?`).get(id) as any;
}

export function updateSessionTitle(id: string, title: string) {
  db.prepare(`UPDATE chat_sessions SET title = ?, updated_at = datetime('now') WHERE id = ?`).run(title, id);
}

export function deleteSession(id: string) {
  db.prepare(`DELETE FROM chat_sessions WHERE id = ?`).run(id);
}

// ─── CHAT MESSAGES ───────────────────────────────────────
export function addMessage(sessionId: string, role: string, content: string) {
  const id = cuid();
  db.prepare(`INSERT INTO chat_messages (id, session_id, role, content) VALUES (?, ?, ?, ?)`)
    .run(id, sessionId, role, content);
  db.prepare(`UPDATE chat_sessions SET updated_at = datetime('now') WHERE id = ?`).run(sessionId);
  return { id, sessionId, role, content };
}

export function getMessages(sessionId: string) {
  return db.prepare(`SELECT * FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC`).all(sessionId) as any[];
}

export default db;