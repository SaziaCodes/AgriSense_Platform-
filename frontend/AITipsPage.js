// src/pages/AITipsPage.js
import React from 'react';
import { useLiveData } from '../hooks/useLiveData';
import { useAuth } from '../context/AuthContext';
import { buildSuggestions } from '../services/alerts';

export default function AITipsPage() {
  const { token } = useAuth();
  const { data, loading } = useLiveData(token, 5000);
  const tips = buildSuggestions(data);

  return (
    <div style={{ padding: '1.75rem 2rem', maxWidth: '800px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
          <h1 style={{ fontFamily: 'var(--display)', fontSize: '28px', fontWeight: '700', color: 'var(--text)', letterSpacing: '-0.03em' }}>
            AI Suggestions
          </h1>
          <span style={{
            fontSize: '10px', fontFamily: 'var(--mono)', fontWeight: '600',
            background: '#ede9fe', color: '#6d28d9',
            padding: '3px 8px', borderRadius: '20px',
          }}>
            AI
          </span>
        </div>
        <p style={{ color: 'var(--text3)', fontSize: '13px', fontFamily: 'var(--mono)' }}>
          Based on current sensor readings — updates every 5 seconds
        </p>
      </div>

      {loading ? (
        <div style={{ color: 'var(--text3)', fontFamily: 'var(--mono)', fontSize: '13px' }}>Loading...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {tips.map((tip, i) => (
            <div key={i} style={{
              display: 'flex', gap: '14px', alignItems: 'flex-start',
              background: 'var(--bg2)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius)', padding: '16px 18px',
              animation: `fadeIn 0.3s ease ${i * 0.05}s both`,
            }}>
              <span style={{ fontSize: '20px', lineHeight: 1, flexShrink: 0, marginTop: '1px' }}>{tip.icon}</span>
              <p style={{ fontSize: '14px', color: 'var(--text2)', lineHeight: 1.6 }}>{tip.text}</p>
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
      `}</style>
    </div>
  );
}
