// src/components/PumpStatus.js
import React from 'react';

export default function PumpStatus({ pumpState, moisture }) {
  const on = !!pumpState;
  return (
    <div style={{
      background: on ? 'rgba(74,222,128,0.08)' : 'rgba(255,255,255,0.03)',
      border: `1px solid ${on ? 'rgba(74,222,128,0.3)' : 'var(--border)'}`,
      borderRadius: 'var(--radius)',
      padding: '16px 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '16px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{
          width: '44px', height: '44px', borderRadius: '12px',
          background: on ? 'rgba(74,222,128,0.15)' : 'var(--surface)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill={on ? '#4ade80' : '#5a8a6a'}>
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0016.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 002 8.5c0 2.3 1.5 4.05 3 5.5l7 7 7-7z"/>
          </svg>
        </div>
        <div>
          <div style={{ fontSize: '15px', fontWeight: '600', fontFamily: 'var(--display)', color: 'var(--text)' }}>
            Water Pump
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text3)', fontFamily: 'var(--mono)', marginTop: '2px' }}>
            {on
              ? `Running — moisture (${moisture ?? '—'}) below threshold`
              : 'Idle — moisture within range'}
          </div>
        </div>
      </div>
      <div style={{
        padding: '5px 14px',
        borderRadius: '20px',
        background: on ? 'var(--green3)' : 'var(--surface)',
        color: on ? '#fff' : 'var(--text3)',
        fontSize: '12px',
        fontFamily: 'var(--mono)',
        fontWeight: '500',
        flexShrink: 0,
      }}>
        {on ? 'ON' : 'OFF'}
      </div>
    </div>
  );
}
