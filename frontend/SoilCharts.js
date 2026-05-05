// src/components/SoilCharts.js
import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const TOOLTIP_STYLE = {
  background: '#0f2318',
  border: '1px solid rgba(74,222,128,0.2)',
  borderRadius: '8px',
  color: '#e2f5ea',
  fontSize: '12px',
  fontFamily: "'JetBrains Mono', monospace",
  padding: '8px 12px',
};

function ChartCard({ title, children }) {
  return (
    <div style={{
      background: 'var(--bg2)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)',
      padding: '1.25rem',
    }}>
      <div style={{
        fontSize: '12px', fontFamily: 'var(--mono)',
        color: 'var(--text3)', textTransform: 'uppercase',
        letterSpacing: '0.08em', marginBottom: '1rem',
      }}>
        {title}
      </div>
      {children}
    </div>
  );
}

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
}

export default function SoilCharts({ history }) {
  if (!history || history.length === 0) {
    return (
      <div style={{ color: 'var(--text3)', fontSize: '13px', fontFamily: 'var(--mono)', padding: '1rem 0' }}>
        No history data yet. Readings will appear here once the Arduino starts sending data.
      </div>
    );
  }

  // Sample down if too many points (max 60 for performance)
  const step = Math.max(1, Math.floor(history.length / 60));
  const data  = history.filter((_, i) => i % step === 0).map(r => ({
    ...r,
    time: formatTime(r.timestamp),
  }));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>

      <ChartCard title="Moisture over time">
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10 }} domain={[0, 1023]} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line type="monotone" dataKey="moisture" stroke="#4ade80" strokeWidth={1.5} dot={false} name="Moisture" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Soil temp & air temp (°C)">
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend />
            <Line type="monotone" dataKey="soil_temp" stroke="#f97316" strokeWidth={1.5} dot={false} name="Soil Temp" />
            <Line type="monotone" dataKey="air_temp"  stroke="#fbbf24" strokeWidth={1.5} dot={false} name="Air Temp" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="pH & EC">
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
            <YAxis yAxisId="ph"  tick={{ fontSize: 10 }} domain={[0, 14]} />
            <YAxis yAxisId="ec"  tick={{ fontSize: 10 }} orientation="right" />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend />
            <Line yAxisId="ph" type="monotone" dataKey="soil_ph" stroke="#a78bfa" strokeWidth={1.5} dot={false} name="pH" />
            <Line yAxisId="ec" type="monotone" dataKey="ec"      stroke="#34d399" strokeWidth={1.5} dot={false} name="EC" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Humidity (%)">
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10 }} domain={[0, 100]} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line type="monotone" dataKey="humidity" stroke="#67e8f9" strokeWidth={1.5} dot={false} name="Humidity %" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="NPK values (mg/kg)">
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend />
            <Line type="monotone" dataKey="nitrogen"   stroke="#4ade80" strokeWidth={1.5} dot={false} name="N" />
            <Line type="monotone" dataKey="phosphorus" stroke="#60a5fa" strokeWidth={1.5} dot={false} name="P" />
            <Line type="monotone" dataKey="potassium"  stroke="#fbbf24" strokeWidth={1.5} dot={false} name="K" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Light intensity (lux)">
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line type="monotone" dataKey="light" stroke="#fde047" strokeWidth={1.5} dot={false} name="Lux" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

    </div>
  );
}
