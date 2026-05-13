'use client';
import { useState, useEffect, useRef } from 'react';
import { Project } from '@/app/page';
import {
  getProject, addFileToProject, removeFileFromProject,
  createSession, getSessions, getMessages, sendProjectMessage, deleteSession,
} from '@/lib/api';
import { getFiles } from '@/lib/api';

interface Props {
  project: Project;
  onBack: () => void;
}

interface SessionType { id: string; title: string; mode: string; updated_at: string; }
interface MessageType { id: string; role: string; content: string; }
interface FileType { id: string; file_id: string; file_name: string; mime_type: string; summary?: string; scanned_at?: string; }

export default function ProjectDetail({ project, onBack }: Props) {
  const [tab, setTab] = useState<'chat' | 'files'>('chat');
  const [projectFiles, setProjectFiles] = useState<FileType[]>([]);
  const [sessions, setSessions] = useState<SessionType[]>([]);
  const [activeSession, setActiveSession] = useState<SessionType | null>(null);
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [driveFiles, setDriveFiles] = useState<any[]>([]);
  const [scanning, setScanning] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { loadProject(); loadDriveFiles(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  async function loadProject() {
    const res = await getProject(project.id);
    setProjectFiles(res.files || []);
    const sRes = await getSessions(project.id);
    setSessions(sRes.sessions || []);
  }

  async function loadDriveFiles() {
    const res = await getFiles();
    setDriveFiles(res.files || []);
  }

  async function handleAddFile(driveFile: any) {
    setScanning(true);
    await addFileToProject(project.id, driveFile.id, driveFile.name, driveFile.mimeType);
    await loadProject();
    setScanning(false);
  }

  async function handleRemoveFile(fileId: string) {
    await removeFileFromProject(project.id, fileId);
    await loadProject();
  }

  async function openSession(session: SessionType) {
    setActiveSession(session);
    const res = await getMessages(session.id);
    setMessages(res.messages || []);
  }

  async function newSession() {
    const res = await createSession(project.id, 'notebook', 'Yeni Sohbet');
    await loadProject();
    openSession(res.session);
  }

  async function handleDeleteSession(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    await deleteSession(id);
    if (activeSession?.id === id) { setActiveSession(null); setMessages([]); }
    await loadProject();
  }

  async function sendMessage() {
    if (!input.trim() || loading || !activeSession) return;
    const q = input; setInput(''); setLoading(true);
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: q }]);
    const res = await sendProjectMessage(activeSession.id, q);
    setMessages(prev => [...prev, { id: Date.now().toString() + '1', role: 'assistant', content: res.answer || res.error }]);
    setLoading(false);
    await loadProject();
  }

  const addedFileIds = new Set(projectFiles.map(f => f.file_id));

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg)' }}>
      {/* Header */}
      <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button className="btn-ghost" onClick={onBack} style={{ fontSize: 12, padding: '6px 12px' }}>← Geri</button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700 }}>◉ {project.name}</div>
          {project.description && <div style={{ fontSize: 12, color: 'var(--text2)' }}>{project.description}</div>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['chat', 'files'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={tab === t ? 'btn-primary' : 'btn-ghost'} style={{ fontSize: 12, padding: '6px 14px' }}>
              {t === 'chat' ? '◎ Sohbet' : '◇ Dosyalar'}
            </button>
          ))}
        </div>
      </div>

      {/* CHAT TAB */}
      {tab === 'chat' && (
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Sessions */}
          <div style={{ width: 220, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--surface)' }}>
            <div style={{ padding: '12px', borderBottom: '1px solid var(--border)' }}>
              <button className="btn-primary" style={{ width: '100%', fontSize: 12 }} onClick={newSession}>+ Yeni Sohbet</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
              {sessions.length === 0 && (
                <div style={{ fontSize: 12, color: 'var(--text2)', textAlign: 'center', padding: '20px 0' }}>
                  Henüz sohbet yok
                </div>
              )}
              {sessions.map(s => (
                <div
                  key={s.id}
                  onClick={() => openSession(s)}
                  style={{
                    padding: '8px 10px', borderRadius: 8, cursor: 'pointer', marginBottom: 2,
                    background: activeSession?.id === s.id ? 'rgba(0,212,255,0.08)' : 'transparent',
                    border: activeSession?.id === s.id ? '1px solid rgba(0,212,255,0.2)' : '1px solid transparent',
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</div>
                    <div style={{ fontSize: 10, color: 'var(--text2)', fontFamily: 'JetBrains Mono, monospace' }}>
                      {new Date(s.updated_at).toLocaleDateString('tr-TR')}
                    </div>
                  </div>
                  <button onClick={e => handleDeleteSession(s.id, e)} style={{ background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer', fontSize: 12, padding: 2 }}>✕</button>
                </div>
              ))}
            </div>
            <div style={{ padding: '8px 12px', borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--text2)' }}>
              <div>◉ {projectFiles.length} dosya</div>
              <div style={{ fontSize: 10, color: 'var(--success)', marginTop: 2 }}>
                {projectFiles.filter(f => f.summary).length} tarandı · hafızada
              </div>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {!activeSession ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, color: 'var(--text2)' }}>
                <div style={{ fontSize: 40 }}>◎</div>
                <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)' }}>Sohbet seç veya yeni oluştur</div>
                <div style={{ fontSize: 13 }}>Proje hafızasından cevaplar alacaksın</div>
              </div>
            ) : (
              <>
                <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
                  {messages.map((msg, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: 14 }}>
                      <div style={{
                        maxWidth: '75%', padding: '10px 14px',
                        borderRadius: msg.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                        background: msg.role === 'user' ? 'linear-gradient(135deg, var(--accent), var(--accent2))' : 'var(--surface2)',
                        border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
                        fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap',
                      }}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div style={{ display: 'flex', gap: 4, padding: '10px 14px', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: '14px 14px 14px 4px', width: 'fit-content' }}>
                      {[0,1,2].map(i => <span key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block', opacity: 0.6 }} />)}
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>
                <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border)', display: 'flex', gap: 10 }}>
                  <input
                    value={input} onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                    placeholder="Proje hakkında sor..."
                    style={{ flex: 1, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 10, padding: '9px 12px', color: 'var(--text)', fontSize: 13, fontFamily: 'Syne, sans-serif', outline: 'none' }}
                    onFocus={e => e.target.style.borderColor = 'var(--accent)'}
                    onBlur={e => e.target.style.borderColor = 'var(--border)'}
                  />
                  <button className="btn-primary" onClick={sendMessage} disabled={loading || !input.trim()}>Gönder</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* FILES TAB */}
      {tab === 'files' && (
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Projedeki dosyalar */}
          <div style={{ flex: 1, padding: '20px', overflowY: 'auto', borderRight: '1px solid var(--border)' }}>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Proje Dosyaları</div>
            {projectFiles.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--text2)' }}>Henüz dosya eklenmedi. Sağdan ekle.</div>
            ) : projectFiles.map(f => (
              <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, marginBottom: 8 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{f.file_name}</div>
                  <div style={{ fontSize: 11, color: f.summary ? 'var(--success)' : 'var(--warning)', fontFamily: 'JetBrains Mono, monospace', marginTop: 2 }}>
                    {f.summary ? `✓ Tarandı · ${f.summary.length} karakter özet` : '⏳ Henüz taranmadı'}
                  </div>
                </div>
                <button onClick={() => handleRemoveFile(f.file_id)} className="btn-ghost" style={{ fontSize: 11, padding: '4px 10px', color: '#f85149' }}>Kaldır</button>
              </div>
            ))}
          </div>

          {/* Drive dosyaları */}
          <div style={{ width: 300, padding: '20px', overflowY: 'auto', background: 'var(--surface)' }}>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Drive'dan Ekle</div>
            {scanning && <div style={{ fontSize: 12, color: 'var(--accent)', marginBottom: 12 }}>⏳ Dosya taranıyor...</div>}
            {driveFiles.map(f => (
              <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px', borderRadius: 8, marginBottom: 4, background: addedFileIds.has(f.id) ? 'rgba(63,185,80,0.08)' : 'transparent' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</div>
                </div>
                {addedFileIds.has(f.id) ? (
                  <span style={{ fontSize: 11, color: 'var(--success)' }}>✓</span>
                ) : (
                  <button onClick={() => handleAddFile(f)} className="btn-ghost" disabled={scanning} style={{ fontSize: 11, padding: '3px 8px' }}>+ Ekle</button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}