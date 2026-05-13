'use client';
import { useState, useEffect } from 'react';
import { getFiles, getDriveFiles, getAuthUrl } from '@/lib/api';

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}

interface Props {
  selectedFiles: { id: string; name: string }[];
  setSelectedFiles: (files: { id: string; name: string }[]) => void;
  fullWidth?: boolean;
}

const MIME_ICONS: Record<string, string> = {
  'application/vnd.google-apps.document': '◻',
  'application/vnd.google-apps.spreadsheet': '▦',
  'application/vnd.google-apps.folder': '◫',
  'application/pdf': '▥',
  'text/csv': '▤',
  'text/plain': '▢',
};

const MIME_LABELS: Record<string, string> = {
  'application/vnd.google-apps.document': 'Docs',
  'application/vnd.google-apps.spreadsheet': 'Sheets',
  'application/vnd.google-apps.folder': 'Klasör',
  'application/pdf': 'PDF',
  'text/csv': 'CSV',
  'text/plain': 'TXT',
};

export default function DrivePanel({ selectedFiles, setSelectedFiles, fullWidth }: Props) {
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadFiles();
  }, []);

  async function loadFiles() {
    setLoading(true);
    try {
      const res = fullWidth ? await getDriveFiles() : await getFiles();
      if (res.success) {
        setFiles(res.files || []);
      } else {
        setError(res.error || 'Dosyalar yüklenemedi');
      }
    } catch {
      setError('Bağlantı hatası');
    } finally {
      setLoading(false);
    }
  }

  function toggleFile(file: DriveFile) {
    if (file.mimeType === 'application/vnd.google-apps.folder') return;
    const isSelected = selectedFiles.some(f => f.id === file.id);
    if (isSelected) {
      setSelectedFiles(selectedFiles.filter(f => f.id !== file.id));
    } else {
      setSelectedFiles([...selectedFiles, { id: file.id, name: file.name }]);
    }
  }

  const filtered = files.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{
      width: fullWidth ? '100%' : 280,
      background: 'var(--surface)',
      borderRight: fullWidth ? 'none' : '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      flexShrink: 0,
    }}>
      {/* Header */}
      <div style={{ padding: '16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
          ◇ Google Drive
        </div>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Dosya ara..."
          style={{
            width: '100%',
            background: 'var(--surface2)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '7px 10px',
            color: 'var(--text)',
            fontSize: 12,
            fontFamily: 'Syne, sans-serif',
            outline: 'none',
          }}
        />
        {!fullWidth && selectedFiles.length > 0 && (
          <div style={{
            marginTop: 8,
            fontSize: 11,
            color: 'var(--accent)',
            fontFamily: 'JetBrains Mono, monospace',
          }}>
            {selectedFiles.length} dosya seçili
          </div>
        )}
      </div>

      {/* File List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
        {loading && (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 40, marginBottom: 4 }} />
          ))
        )}

        {error && (
          <div style={{ padding: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 12 }}>{error}</div>
            <button className="btn-primary" style={{ fontSize: 12 }} onClick={async () => {
              const { authUrl } = await getAuthUrl();
              window.open(authUrl, '_blank');
              setTimeout(loadFiles, 3000);
            }}>
              Google ile Bağlan
            </button>
          </div>
        )}

        {!loading && !error && filtered.map(file => {
          const isSelected = selectedFiles.some(f => f.id === file.id);
          const isFolder = file.mimeType === 'application/vnd.google-apps.folder';
          const icon = MIME_ICONS[file.mimeType] || '▢';
          const label = MIME_LABELS[file.mimeType] || 'Dosya';

          return (
            <div
              key={file.id}
              onClick={() => toggleFile(file)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 8,
                cursor: isFolder ? 'default' : 'pointer',
                background: isSelected ? 'rgba(0,212,255,0.08)' : 'transparent',
                border: isSelected ? '1px solid rgba(0,212,255,0.2)' : '1px solid transparent',
                marginBottom: 2,
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => {
                if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'var(--surface2)';
              }}
              onMouseLeave={e => {
                if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent';
              }}
            >
              <span style={{
                fontSize: 16,
                color: isSelected ? 'var(--accent)' : 'var(--text2)',
                flexShrink: 0,
              }}>
                {icon}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: isSelected ? 'var(--text)' : 'var(--text)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}>
                  {file.name}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text2)', fontFamily: 'JetBrains Mono, monospace' }}>
                  {label}
                </div>
              </div>
              {isSelected && (
                <span style={{ fontSize: 10, color: 'var(--accent)', flexShrink: 0 }}>✓</span>
              )}
            </div>
          );
        })}
      </div>

      {!fullWidth && selectedFiles.length > 0 && (
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
          <button
            className="btn-ghost"
            style={{ width: '100%', fontSize: 11 }}
            onClick={() => setSelectedFiles([])}
          >
            Seçimi Temizle
          </button>
        </div>
      )}
    </div>
  );
}