// src/services/api.js
// All communication with the Django backend lives here.
// The proxy in package.json forwards /api/* to http://127.0.0.1:8000

const BASE = '/api';

function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Token ${token}`,
  };
}

// ── Auth ──────────────────────────────────────────────────
export async function login(username, password) {
  const res = await fetch(`${BASE}/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.non_field_errors?.[0] || 'Invalid credentials');
  }
  return res.json(); // { token }
}

// ── Soil readings ─────────────────────────────────────────
export async function fetchLatest(token) {
  const res = await fetch(`${BASE}/soil/latest/`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error('Failed to fetch latest reading');
  return res.json();
}

export async function fetchHistory(token, hours = 24) {
  const res = await fetch(`${BASE}/soil/readings/?hours=${hours}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error('Failed to fetch history');
  return res.json();
}

export async function fetchStats(token, hours = 24) {
  const res = await fetch(`${BASE}/soil/stats/?hours=${hours}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}

// ── CSV export ────────────────────────────────────────────
export async function exportCSV(token, hours = 24) {
  const data = await fetchHistory(token, hours);
  const rows = data.results || data;

  const headers = [
    'timestamp','moisture','soil_temp','soil_ph','ec',
    'nitrogen','phosphorus','potassium',
    'air_temp','humidity','light','pump_state'
  ];

  const csv = [
    headers.join(','),
    ...rows.map(r => headers.map(h => r[h] ?? '').join(','))
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `agrisense_soil_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
