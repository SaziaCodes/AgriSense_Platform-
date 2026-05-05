// src/pages/DashboardPage.js
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLiveData } from '../hooks/useLiveData';
import { fetchHistory } from '../services/api';
import MetricCard from '../components/MetricCard';
import PumpStatus from '../components/PumpStatus';
import SoilCharts from '../components/SoilCharts';

const METRIC_KEYS = [
  'moisture','soil_temp','soil_ph','ec',
  'nitrogen','phosphorus','potassium',
  'air_temp','humidity','light',
];

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: '2rem' }}>
      <div style={{
        fontSize: '11px', fontFamily: 'var(--mono)', color: 'var(--text3)',
        textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem',
      }}>
        {title}
      </div>
      {children}
    </div>
  );
}

export default function DashboardPage() {
  const { token } = useAuth();
  const { data, error, loading } = useLiveData(token, 2000);
  const [history, setHistory] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Fetch 24h history on mount and every 60s
  useEffect(() => {
    async function load() {
      try {
        const h = await fetchHistory(token, 24);
        setHistory(h.results || h);
      } catch {}
    }
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [token]);

  useEffect(() => {
    if (data) setLastUpdated(new Date());
  }, [data]);

  if (loading) {
    return (
      <div style={{ padding: '2rem', color: 'var(--text3)', fontFamily: 'var(--mono)', fontSize: '13px' }}>
        Connecting to backend...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2rem' }}>
        <div style={{
          background: 'var(--red-dim)', border: '1px solid rgba(248,113,113,0.3)',
          borderRadius: 'var(--radius)', padding: '16px 20px', color: 'var(--red)',
          fontFamily: 'var(--mono)', fontSize: '13px',
        }}>
          Backend error: {error}
          <br />
          <span style={{ color: 'var(--text3)', fontSize: '12px' }}>
            Make sure Django is running at http://127.0.0.1:8000
          </span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '1.75rem 2rem', maxWidth: '1200px' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--display)', fontSize: '28px', fontWeight: '700', color: 'var(--text)', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            Soil Dashboard
          </h1>
          <p style={{ color: 'var(--text3)', fontSize: '13px', fontFamily: 'var(--mono)', marginTop: '4px' }}>
            Zone A · Real-time sensor feed
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: data ? 'var(--green)' : 'var(--text3)', animation: data ? 'pulse 1.4s ease-in-out infinite' : 'none' }} />
          <span style={{ fontSize: '12px', color: 'var(--text3)', fontFamily: 'var(--mono)' }}>
            {data ? `Live · updated ${lastUpdated?.toLocaleTimeString()}` : 'No data'}
          </span>
        </div>
      </div>

      {/* Pump */}
      <Section title="Pump status">
        <PumpStatus pumpState={data?.pump_state} moisture={data?.moisture} />
      </Section>

      {/* Moisture bar */}
      {data?.moisture !== undefined && (
        <Section title="Moisture level">
          <div style={{ marginBottom: '6px', display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text3)', fontFamily: 'var(--mono)' }}>
            <span>Dry (0)</span>
            <span style={{ color: 'var(--text2)' }}>Current: {Math.round(data.moisture)}</span>
            <span>Wet (1023)</span>
          </div>
          <div style={{ height: '10px', background: 'var(--surface)', borderRadius: '5px', overflow: 'hidden', border: '1px solid var(--border)' }}>
            <div style={{
              height: '100%',
              width: `${(data.moisture / 1023 * 100).toFixed(1)}%`,
              background: data.moisture < 350 ? 'var(--amber)' : data.moisture > 520 ? 'var(--green)' : 'var(--blue)',
              borderRadius: '5px',
              transition: 'width 0.8s ease',
            }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text3)', fontFamily: 'var(--mono)', marginTop: '4px' }}>
            <span>Dry threshold: 350</span>
            <span>Wet threshold: 520</span>
          </div>
        </Section>
      )}

      {/* Live metrics grid */}
      <Section title="Live readings">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          gap: '10px',
        }}>
          {METRIC_KEYS.map(key => (
            <MetricCard key={key} fieldKey={key} value={data?.[key]} />
          ))}
        </div>
      </Section>

      {/* Charts */}
      <Section title="24-hour history">
        <SoilCharts history={history} />
      </Section>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.3} }
      `}</style>
    </div>
  );
}
