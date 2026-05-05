// src/components/AlertsPanel.js
import React from 'react';

const severityStyle = {
  critical: { bg: 'var(--red-dim)',   border: 'rgba(248,113,113,0.25)', color: 'var(--red)',   icon: '!' },
  warning:  { bg: 'var(--amber-dim)', border: 'rgba(251,191,36,0.25)',  color: 'var(--amber)', icon: '~' },
};

export default function AlertsPanel({ alerts }) {
  if (!alerts || alerts.length === 0) {
    return (
      <div style={{
        background: 'rgba(74,222,128,0.05)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: '20px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}>
        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--green)', flexShrink: 0 }} />
        <span style={{ fontSize: '14px', color: 'var(--text2)', fontFamily: 'var(--mono)' }}>
          All sensors within normal range — no alerts
        </span>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {alerts.map((a, i) => {
        const s = severityStyle[a.severity] || severityStyle.warning;
        return (
          <div key={i} style={{
            background: s.bg,
            border: `1px solid ${s.border}`,
            borderRadius: 'var(--radius)',
            padding: '14px 16px',
            display: 'flex',
            gap: '14px',
            alignItems: 'flex-start',
          }}>
            <div style={{
              width: '28px', height: '28px', borderRadius: '6px',
              background: s.bg, border: `1px solid ${s.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: '700', fontSize: '14px', color: s.color, flexShrink: 0,
            }}>
              {s.icon}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '13px', fontWeight: '600', color: s.color, fontFamily: 'var(--mono)' }}>
                {a.label}: {a.value}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text2)', marginTop: '3px' }}>
                {a.message}
              </div>
            </div>
            <div style={{
              fontSize: '10px', fontFamily: 'var(--mono)', color: 'var(--text3)',
              padding: '3px 8px', background: 'rgba(0,0,0,0.2)', borderRadius: '4px',
              flexShrink: 0, alignSelf: 'center',
            }}>
              {a.severity.toUpperCase()}
            </div>
          </div>
        );
      })}
    </div>
  );
}
