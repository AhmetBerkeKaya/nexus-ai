'use client';
import { useState, useRef, useEffect } from 'react';
import { chatGemini, chatWithFiles } from '@/lib/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface Props {
  mode: 'general' | 'notebook';
  selectedFiles?: { id: string; name: string }[];
}

export default function ChatPanel({ mode, selectedFiles = [] }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function send() {
    if (!input.trim() || loading) return;
    if (mode === 'notebook' && selectedFiles.length === 0) {
      alert('Lütfen soldan en az bir dosya seçin');
      return;
    }

    const userMsg: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      let reply = '';
      if (mode === 'notebook') {
        const res = await chatWithFiles(
          input,
          selectedFiles.map(f => f.id),
          messages
        );
        reply = res.answer || res.error;
      } else {
        const res = await chatGemini([...messages, userMsg]);
        reply = res.reply || res.error;
      }
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: '❌ Hata oluştu.' }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      background: 'var(--bg)',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 24px',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>
            {mode === 'notebook' ? '◈ Drive Chat' : '◎ Genel Chat'}
          </div>
          {mode === 'notebook' && (
            <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 2, fontFamily: 'JetBrains Mono, monospace' }}>
              {selectedFiles.length} dosya seçili
            </div>
          )}
        </div>
        {messages.length > 0 && (
          <button className="btn-ghost" onClick={() => setMessages([])} style={{ fontSize: 11 }}>
            Temizle
          </button>
        )}
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        {messages.length === 0 && (
          <div style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            color: 'var(--text2)',
          }}>
            <div style={{ fontSize: 40 }}>{mode === 'notebook' ? '◈' : '◎'}</div>
            <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)' }}>
              {mode === 'notebook' ? 'Drive dosyalarınla konuş' : 'Nexus AI ile konuş'}
            </div>
            <div style={{ fontSize: 13, textAlign: 'center', maxWidth: 300 }}>
              {mode === 'notebook'
                ? 'Soldan dosya seç, sonra sorunu sor'
                : 'Herhangi bir şey sorabilirsin'}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className="animate-fadeInUp"
            style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              marginBottom: 16,
            }}
          >
            <div style={{
              maxWidth: '75%',
              padding: '12px 16px',
              borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
              background: msg.role === 'user'
                ? 'linear-gradient(135deg, var(--accent), var(--accent2))'
                : 'var(--surface2)',
              border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
              fontSize: 14,
              lineHeight: 1.6,
              whiteSpace: 'pre-wrap',
            }}>
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <div style={{
              padding: '12px 16px',
              background: 'var(--surface2)',
              border: '1px solid var(--border)',
              borderRadius: '16px 16px 16px 4px',
              display: 'flex',
              gap: 4,
              alignItems: 'center',
            }}>
              {[0,1,2].map(i => (
                <span key={i} style={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: 'var(--accent)',
                  display: 'inline-block',
                  animation: `pulse-glow 1s ease-in-out ${i * 0.2}s infinite`,
                }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '16px 24px',
        borderTop: '1px solid var(--border)',
        display: 'flex',
        gap: 10,
      }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
          placeholder={mode === 'notebook' ? 'Dosyalar hakkında sor...' : 'Mesaj yaz...'}
          style={{
            flex: 1,
            background: 'var(--surface2)',
            border: '1px solid var(--border)',
            borderRadius: 10,
            padding: '10px 14px',
            color: 'var(--text)',
            fontSize: 14,
            fontFamily: 'Syne, sans-serif',
            outline: 'none',
            transition: 'border-color 0.2s',
          }}
          onFocus={e => e.target.style.borderColor = 'var(--accent)'}
          onBlur={e => e.target.style.borderColor = 'var(--border)'}
        />
        <button
          className="btn-primary"
          onClick={send}
          disabled={loading || !input.trim()}
        >
          Gönder
        </button>
      </div>
    </div>
  );
}