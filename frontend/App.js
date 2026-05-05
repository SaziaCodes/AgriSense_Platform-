// src/App.js
import React, { useMemo } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useLiveData } from './hooks/useLiveData';
import { buildAlerts } from './services/alerts';

import Sidebar      from './components/Sidebar';
import LoginPage    from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import HistoryPage  from './pages/HistoryPage';
import AlertsPage   from './pages/AlertsPage';
import AITipsPage   from './pages/AITipsPage';

// Layout wrapper shown when logged in
function AppLayout() {
  const { token } = useAuth();
  const { data }  = useLiveData(token, 2000);
  const alertCount = useMemo(() => buildAlerts(data).length, [data]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar alertCount={alertCount} />
      <main style={{ flex: 1, overflowY: 'auto', background: 'var(--bg)' }}>
        <Routes>
          <Route path="/"        element={<DashboardPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/alerts"  element={<AlertsPage />} />
          <Route path="/ai-tips" element={<AITipsPage />} />
          <Route path="*"        element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

// Route guard
function Root() {
  const { token } = useAuth();
  return token ? <AppLayout /> : <LoginPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Root />
      </BrowserRouter>
    </AuthProvider>
  );
}
