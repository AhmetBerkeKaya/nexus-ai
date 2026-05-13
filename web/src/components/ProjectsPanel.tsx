'use client';
import { useState, useEffect } from 'react';
import { getProjects, createProject, deleteProject } from '@/lib/api';
import { Project } from '@/app/page';

interface Props {
  onSelectProject: (p: Project) => void;
}

export default function ProjectsPanel({ onSelectProject }: Props) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const res = await getProjects();
    setProjects(res.projects || []);
    setLoading(false);
  }

  async function handleCreate() {
    if (!name.trim()) return;
    setCreating(true);
    await createProject(name.trim(), desc.trim());
    setName(''); setDesc(''); setShowForm(false);
    await load();
    setCreating(false);
  }

  async function handleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm('Projeyi sil?')) return;
    await deleteProject(id);
    await load();
  }

  return (
    <div style={{ flex: 1, padding: '32px', overflowY: 'auto', background: 'var(--bg)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.5px' }}>◉ Projeler</h1>
          <p style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>
            Her proje dosyalarını tarar, hafızasında tutar
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}>+ Yeni Proje</button>
      </div>

      {/* Create Form */}
      {showForm && (
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 12, padding: 20, marginBottom: 24,
          animation: 'fadeInUp 0.2s ease',
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Yeni Proje</div>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Proje adı *"
            style={{
              width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)',
              borderRadius: 8, padding: '9px 12px', color: 'var(--text)', fontSize: 13,
              fontFamily: 'Syne, sans-serif', outline: 'none', marginBottom: 10,
            }}
          />
          <input
            value={desc}
            onChange={e => setDesc(e.target.value)}
            placeholder="Açıklama (opsiyonel)"
            style={{
              width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)',
              borderRadius: 8, padding: '9px 12px', color: 'var(--text)', fontSize: 13,
              fontFamily: 'Syne, sans-serif', outline: 'none', marginBottom: 14,
            }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-primary" onClick={handleCreate} disabled={creating || !name.trim()}>
              {creating ? 'Oluşturuluyor...' : 'Oluştur'}
            </button>
            <button className="btn-ghost" onClick={() => setShowForm(false)}>İptal</button>
          </div>
        </div>
      )}

      {/* Projects Grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 120 }} />)}
        </div>
      ) : projects.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text2)' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>◉</div>
          <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)', marginBottom: 8 }}>
            Henüz proje yok
          </div>
          <div style={{ fontSize: 13 }}>Yeni proje oluşturarak başla</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {projects.map(p => (
            <div
              key={p.id}
              onClick={() => onSelectProject(p)}
              style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 12, padding: 20, cursor: 'pointer',
                transition: 'all 0.15s', position: 'relative',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)';
                (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
                (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
              }}
            >
              <div style={{ fontSize: 24, marginBottom: 10 }}>◉</div>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>{p.name}</div>
              {p.description && (
                <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 8 }}>{p.description}</div>
              )}
              <div style={{ fontSize: 11, color: 'var(--text2)', fontFamily: 'JetBrains Mono, monospace' }}>
                {new Date(p.created_at).toLocaleDateString('tr-TR')}
              </div>
              <button
                onClick={e => handleDelete(p.id, e)}
                style={{
                  position: 'absolute', top: 12, right: 12,
                  background: 'transparent', border: 'none',
                  color: 'var(--text2)', cursor: 'pointer', fontSize: 14,
                  padding: 4, borderRadius: 4, transition: 'color 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#f85149'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'var(--text2)'}
              >✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}