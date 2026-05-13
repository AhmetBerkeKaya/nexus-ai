'use client';
import { signIn } from 'next-auth/react';

export default function LoginPage() {
  return (
    <div style={{
      height: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: 'var(--bg)', flexDirection: 'column', gap: 32,
    }}>
      {/* Logo */}
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontSize: 48, fontWeight: 800, letterSpacing: '-2px',
          background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          marginBottom: 8,
        }}>NEXUS AI</div>
        <div style={{ fontSize: 14, color: 'var(--text2)', fontFamily: 'JetBrains Mono, monospace' }}>
          intelligent agent platform
        </div>
      </div>

      {/* Card */}
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 16, padding: '40px 48px', textAlign: 'center',
        minWidth: 360,
      }}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Hoş Geldin</div>
        <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 28 }}>
          Google Drive'ına bağlanmak için giriş yap
        </div>

        <button
          onClick={() => signIn('google', { callbackUrl: '/' })}
          style={{
            width: '100%', padding: '12px', borderRadius: 10,
            background: 'white', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
            fontSize: 14, fontWeight: 600, color: '#1a1a1a',
            fontFamily: 'Syne, sans-serif', transition: 'opacity 0.2s',
          }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = '0.9'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = '1'}
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Google ile Giriş Yap
        </button>

        <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 20, lineHeight: 1.5 }}>
          Giriş yaparak Drive dosyalarına erişim izni vermiş olursun
        </div>
      </div>

      {/* Features */}
      <div style={{ display: 'flex', gap: 24, fontSize: 12, color: 'var(--text2)' }}>
        {['◎ AI Chat', '◈ Drive Entegrasyonu', '◉ Proje Hafızası'].map(f => (
          <span key={f}>{f}</span>
        ))}
      </div>
    </div>
  );
}