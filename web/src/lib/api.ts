const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function getFiles(folderId?: string) {
  const url = folderId 
    ? `${API}/api/notebook/files?folderId=${folderId}`
    : `${API}/api/notebook/files`;
  const res = await fetch(url);
  return res.json();
}

export async function chatWithFiles(
  question: string,
  fileIds: string[],
  history: { role: string; content: string }[] = []
) {
  const res = await fetch(`${API}/api/notebook/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, fileIds, history }),
  });
  return res.json();
}

export async function chatGemini(
  messages: { role: string; content: string }[],
  systemPrompt?: string
) {
  const res = await fetch(`${API}/api/chat/gemini`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, systemPrompt }),
  });
  return res.json();
}

export async function getDriveFiles(folderId?: string) {
  const url = folderId
    ? `${API}/api/drive/files?folderId=${folderId}`
    : `${API}/api/drive/files`;
  const res = await fetch(url);
  return res.json();
}

export async function getAuthUrl() {
  const res = await fetch(`${API}/api/drive/auth`);
  return res.json();
}

// ─── PROJECTS ────────────────────────────────────────────
export async function getProjects() {
  const res = await fetch(`${API}/api/projects`);
  return res.json();
}

export async function createProject(name: string, description?: string) {
  const res = await fetch(`${API}/api/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, description }),
  });
  return res.json();
}

export async function getProject(id: string) {
  const res = await fetch(`${API}/api/projects/${id}`);
  return res.json();
}

export async function deleteProject(id: string) {
  const res = await fetch(`${API}/api/projects/${id}`, { method: 'DELETE' });
  return res.json();
}

export async function addFileToProject(projectId: string, fileId: string, fileName: string, mimeType: string) {
  const res = await fetch(`${API}/api/projects/${projectId}/files`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileId, fileName, mimeType }),
  });
  return res.json();
}

export async function removeFileFromProject(projectId: string, fileId: string) {
  const res = await fetch(`${API}/api/projects/${projectId}/files/${fileId}`, { method: 'DELETE' });
  return res.json();
}

export async function createSession(projectId: string, mode: string, title?: string) {
  const res = await fetch(`${API}/api/projects/${projectId}/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode, title }),
  });
  return res.json();
}

export async function getSessions(projectId: string) {
  const res = await fetch(`${API}/api/projects/${projectId}/sessions`);
  return res.json();
}

export async function getMessages(sessionId: string) {
  const res = await fetch(`${API}/api/projects/sessions/${sessionId}/messages`);
  return res.json();
}

export async function sendProjectMessage(sessionId: string, question: string) {
  const res = await fetch(`${API}/api/projects/sessions/${sessionId}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });
  return res.json();
}

export async function deleteSession(sessionId: string) {
  const res = await fetch(`${API}/api/projects/sessions/${sessionId}`, { method: 'DELETE' });
  return res.json();
}