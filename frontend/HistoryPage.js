// src/pages/HistoryPage.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchHistory, exportCSV } from '../services/api';
import SoilCharts from '../components/SoilCharts';

const HOURS_OPTIONS = [6, 12, 24, 48, 72];

export default function HistoryPage() {
  const { token } = useAuth();
  const [history, setHistory] = useState([]);
  const [hours,   setHours]   = useState(24);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    setLoading(true);
    fetchHistory(token, hours)
      .then(d => setHistory(d.results || d))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [token, hours]);

  const tableRows = [...history].reverse().slice(0, 100);

  return (
    <div style={{ padding: '1.75rem 2rem', maxWidth: '1200px' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--display)', fontSize: '28px', fontWeight: '700', color: 'var(--text)', letterSpacing: '-0.03em' }}>
            History
          </h1>
          <p style={{ color: 'var(--text3)', fontSize: '13px', fontFamily: 'var(--mono)', marginTop: '4px' }}>
            {history.length} readings
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          {HOURS_OPTIONS.map(h => (
            <button key={h}
              onClick={() => setHours(h)}
              style={{
                padding: '6px 14px', borderRadius: '6px', fontSize: '12px',
                fontFamily: 'var(--mono)', cursor: 'pointer', border: '1px solid',
                borderColor: hours === h ? 'var(--green2)' : 'var(--border)',
                background: hours === h ? 'var(--green-dim)' : 'transparent',
                color: hours === h ? 'var(--green)' : 'var(--text3)',
                transition: 'all 0.15s',
              }}
            >
              {h}h
            </button>
          ))}
          <button
            onClick={() => exportCSV(token, hours)}
            style={{
              padding: '6px 16px', borderRadius: '6px', fontSize: '12px',
              fontFamily: 'var(--mono)', cursor: 'pointer',
              border: '1px solid var(--border2)',
              background: 'var(--surface)',
              color: 'var(--text2)', transition: 'all 0.15s',
            }}
          >
            Export CSV ↓
          </button>
        </div>
      </div>

      {loading && <div style={{ color: 'var(--text3)', fontFamily: 'var(--mono)', fontSize: '13px' }}>Loading...</div>}
      {error   && <div style={{ color: 'var(--red)',   fontFamily: 'var(--mono)', fontSize: '13px' }}>Error: {error}</div>}

      {!loading && !error && (
        <>
          {/* Charts */}
          <div style={{ marginBottom: '2rem' }}>
            <div style={{ fontSize: '11px', fontFamily: 'var(--mono)', color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
              Charts
            </div>
            <SoilCharts history={history} />
          </div>

          {/* Table */}
          <div style={{ fontSize: '11px', fontFamily: 'var(--mono)', color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
            Recent readings (last 100)
          </div>
          <div style={{ overflowX: 'auto', background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', fontFamily: 'var(--mono)' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Time','Moisture','Soil°C','pH','EC','N','P','K','Air°C','Hum%','Lux','Pump'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', color: 'var(--text3)', fontWeight: '500', textAlign: 'left', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((r, i) => (
                  <tr key={r.id || i} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.1s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '9px 14px', color: 'var(--text3)', whiteSpace: 'nowrap' }}>
                      {new Date(r.timestamp).toLocaleTimeString()}
                    </td>
                    <td style={{ padding: '9px 14px', color: 'var(--text)' }}>{r.moisture ?? '—'}</td>
                    <td style={{ padding: '9px 14px', color: 'var(--text)' }}>{r.soil_temp?.toFixed(1) ?? '—'}</td>
                    <td style={{ padding: '9px 14px', color: 'var(--text)' }}>{r.soil_ph?.toFixed(1) ?? '—'}</td>
                    <td style={{ padding: '9px 14px', color: 'var(--text)' }}>{r.ec?.toFixed(2) ?? '—'}</td>
                    <td style={{ padding: '9px 14px', color: 'var(--text)' }}>{r.nitrogen ?? '—'}</td>
                    <td style={{ padding: '9px 14px', color: 'var(--text)' }}>{r.phosphorus ?? '—'}</td>
                    <td style={{ padding: '9px 14px', color: 'var(--text)' }}>{r.potassium ?? '—'}</td>
                    <td style={{ padding: '9px 14px', color: 'var(--text)' }}>{r.air_temp?.toFixed(1) ?? '—'}</td>
                    <td style={{ padding: '9px 14px', color: 'var(--text)' }}>{r.humidity?.toFixed(0) ?? '—'}</td>
                    <td style={{ padding: '9px 14px', color: 'var(--text)' }}>{r.light ?? '—'}</td>
                    <td style={{ padding: '9px 14px' }}>
                      <span style={{
                        fontSize: '10px', padding: '2px 8px', borderRadius: '10px',
                        background: r.pump_state ? 'var(--green-dim)' : 'transparent',
                        color: r.pump_state ? 'var(--green)' : 'var(--text3)',
                        border: `1px solid ${r.pump_state ? 'rgba(74,222,128,0.3)' : 'var(--border)'}`,
                      }}>
                        {r.pump_state ? 'ON' : 'OFF'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
