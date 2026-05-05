// src/components/MetricCard.js
import React from 'react';
import { RANGES, getStatus } from '../services/alerts';

const statusColors = {
  ok:       { bg: 'rgba(74,222,128,0.08)',  border: 'rgba(74,222,128,0.2)',  dot: '#4ade80', label: 'Normal'  },
  warning:  { bg: 'rgba(251,191,36,0.08)',  border: 'rgba(251,191,36,0.2)',  dot: '#fbbf24', label: 'Caution' },
  critical: { bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.2)', dot: '#f87171', label: 'Alert'   },
  unknown:  { bg: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.08)',dot: '#5a8a6a', label: '—'       },
};

export default function MetricCard({ fieldKey, value }) {
  const range  = RANGES[fieldKey];
  const status = getStatus(fieldKey, value);
  const colors = statusColors[status];

  const displayValue = () => {
    if (value === null || value === undefined) return '—';
    if (!range) return value;
    return range.decimals === 0 ? Math.round(value) : Number(value).toFixed(range.decimals);
  };

  return (
    <div style={{
      background: colors.bg,
      border: `1px solid ${colors.border}`,
      borderRadius: 'var(--radius)',
      padding: '14px 16px',
      transition: 'transform 0.15s',
      cursor: 'default',
    }}
      onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
      onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
    >
      <div style={{ fontSize: '11px', color: 'var(--text3)', fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
        {range?.label || fieldKey}
      </div>
      <div style={{ fontFamily: 'var(--mono)', fontSize: '24px', fontWeight: '500', color: 'var(--text)', lineHeight: 1.1 }}>
        {displayValue()}
        <span style={{ fontSize: '12px', color: 'var(--text3)', marginLeft: '3px' }}>{range?.unit}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '6px' }}>
        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: colors.dot }} />
        <span style={{ fontSize: '11px', color: colors.dot, fontFamily: 'var(--mono)' }}>{colors.label}</span>
      </div>
    </div>
  );
}
