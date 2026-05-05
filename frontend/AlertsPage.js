// src/pages/AlertsPage.js
import React from 'react';
import { useLiveData } from '../hooks/useLiveData';
import { useAuth } from '../context/AuthContext';
import { buildAlerts } from '../services/alerts';
import AlertsPanel from '../components/AlertsPanel';

export default function AlertsPage() {
  const { token } = useAuth();
  const { data, loading } = useLiveData(token, 2000);
  const alerts = buildAlerts(data);

  return (
    <div style={{ padding: '1.75rem 2rem', maxWidth: '800px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontFamily: 'var(--display)', fontSize: '28px', fontWeight: '700', color: 'var(--text)', letterSpacing: '-0.03em' }}>
          Alerts
        </h1>
        <p style={{ color: 'var(--text3)', fontSize: '13px', fontFamily: 'var(--mono)', marginTop: '4px' }}>
          {loading ? 'Loading...' : alerts.length === 0 ? 'All clear' : `${alerts.length} active alert${alerts.length > 1 ? 's' : ''}`}
        </p>
      </div>

      {/* Summary pills */}
      {!loading && alerts.length > 0 && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          {['critical','warning'].map(sev => {
            const count = alerts.filter(a => a.severity === sev).length;
            if (!count) return null;
            const color = sev === 'critical' ? 'var(--red)' : 'var(--amber)';
            const bg    = sev === 'critical' ? 'var(--red-dim)' : 'var(--amber-dim)';
            return (
              <div key={sev} style={{
                padding: '4px 14px', borderRadius: '20px',
                background: bg, color,
                fontSize: '12px', fontFamily: 'var(--mono)', fontWeight: '500',
                border: `1px solid ${color}40`,
              }}>
                {count} {sev}
              </div>
            );
          })}
        </div>
      )}

      <AlertsPanel alerts={alerts} />
    </div>
  );
}
