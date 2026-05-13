'use client';
import { View, Project } from '@/app/page';

interface Props {
  view: View;
  setView: (v: View) => void;
  activeProject?: Project | null;
}

const NAV = [
  { id: 'chat',     label: 'Genel Chat',  icon: '◎' },
  { id: 'notebook', label: 'Drive Chat',  icon: '◈' },
  { id: 'projects', label: 'Projeler',    icon: '◉' },
  { id: 'drive',    label: 'Drive',       icon: '◇' },
] as const;

export default function Sidebar({ view, setView, activeProject }: Props) {
  return (
    <aside style={{
      width: 220,
      background: 'var(--surface)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 0',
      flexShrink: 0,
    }}>
      <div style={{ padding: '0 20px 28px' }}>
        <div style={{
          fontSize: 20, fontWeight: 800, letterSpacing: '-0.5px',
          background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>NEXUS AI</div>
        <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 2, fontFamily: 'JetBrains Mono, monospace' }}>
          v1.0 · agent platform
        </div>
      </div>

      <nav style={{ flex: 1 }}>
        {NAV.map(item => (
          <button key={item.id} onClick={() => setView(item.id)} style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 20px',
            background: view === item.id ? 'rgba(0,212,255,0.08)' : 'transparent',
            borderTop: 'none', borderRight: 'none', borderBottom: 'none',
            borderLeft: view === item.id ? '2px solid var(--accent)' : '2px solid transparent',
            color: view === item.id ? 'var(--accent)' : 'var(--text2)',
            fontSize: 13, fontFamily: 'Syne, sans-serif',
            fontWeight: view === item.id ? 600 : 400,
            cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left' as const,
          }}>
            <span style={{ fontSize: 16 }}>{item.icon}</span>
            {item.label}
          </button>
        ))}

        {view === 'projects' && activeProject && (
          <div style={{
            margin: '8px 12px', padding: '8px 10px',
            background: 'rgba(124,58,237,0.1)', borderRadius: 8,
            border: '1px solid rgba(124,58,237,0.2)',
          }}>
            <div style={{ fontSize: 10, color: 'var(--accent2)', marginBottom: 2 }}>AKTİF PROJE</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activeProject.name}
            </div>
          </div>
        )}
      </nav>

      <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text2)' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} />
          Gemini 1.5 Flash
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text2)', marginTop: 4 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} />
          Google Drive
        </div>
      </div>
    </aside>
  );
}