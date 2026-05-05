// src/context/AuthContext.js
import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('agrisense_token') || null);

  function saveToken(t) {
    localStorage.setItem('agrisense_token', t);
    setToken(t);
  }

  function logout() {
    localStorage.removeItem('agrisense_token');
    setToken(null);
  }

  return (
    <AuthContext.Provider value={{ token, saveToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
