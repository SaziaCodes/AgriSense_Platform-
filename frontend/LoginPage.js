// src/pages/LoginPage.js
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { login } from '../services/api';

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg)',
    padding: '1rem',
  },
  card: {
    width: '100%',
    maxWidth: '400px',
    background: 'var(--bg2)',
    border: '1px solid var(--border2)',
    borderRadius: 'var(--radius-lg)',
    padding: '2.5rem 2rem',
  },
  logoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '2rem',
  },
  logoBox: {
    width: '42px',
    height: '42px',
    borderRadius: '10px',
    background: 'var(--green3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    fontFamily: 'var(--display)',
    fontSize: '22px',
    fontWeight: '700',
    color: 'var(--text)',
    letterSpacing: '-0.02em',
  },
  sub: {
    fontSize: '12px',
    color: 'var(--text3)',
    fontFamily: 'var(--mono)',
  },
  label: {
    display: 'block',
    fontSize: '12px',
    color: 'var(--text3)',
    fontFamily: 'var(--mono)',
    marginBottom: '6px',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    background: 'var(--bg3)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    color: 'var(--text)',
    fontSize: '14px',
    fontFamily: 'var(--sans)',
    outline: 'none',
    transition: 'border-color 0.2s',
    marginBottom: '1rem',
  },
  btn: {
    width: '100%',
    padding: '11px',
    background: 'var(--green3)',
    border: 'none',
    borderRadius: 'var(--radius)',
    color: '#fff',
    fontSize: '14px',
    fontFamily: 'var(--sans)',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '0.5rem',
    transition: 'opacity 0.2s',
  },
  error: {
    background: 'var(--red-dim)',
    border: '1px solid rgba(248,113,113,0.3)',
    borderRadius: 'var(--radius)',
    padding: '10px 14px',
    color: 'var(--red)',
    fontSize: '13px',
    marginBottom: '1rem',
  },
};

export default function LoginPage() {
  const { saveToken } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { token } = await login(username, password);
      saveToken(token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logoRow}>
          <div style={styles.logoBox}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="rgba(74,222,128,0.2)"/>
              <path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A4.49 4.49 0 008 20C19 20 22 3 22 3c-1 2-8 2-13 6 1-5 7-6 7-6S14 1 9 4C5 7 4 11 4 11c0 0-1.83 7.36 3 7.97V21h2v-4s6-1 8-9z" fill="#4ade80"/>
            </svg>
          </div>
          <div>
            <div style={styles.brand}>AgriSense</div>
            <div style={styles.sub}>Soil Monitoring System</div>
          </div>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <label style={styles.label}>Username</label>
          <input
            style={styles.input}
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="Enter your username"
            autoFocus
            required
          />
          <label style={styles.label}>Password</label>
          <input
            style={styles.input}
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
          <button style={{ ...styles.btn, opacity: loading ? 0.6 : 1 }} type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '12px', color: 'var(--text3)', fontFamily: 'var(--mono)' }}>
          Use the Django superuser credentials you created
        </p>
      </div>
    </div>
  );
}
