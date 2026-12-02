import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alertCount, setAlertCount] = useState(0);

  const refreshAlertCount = useCallback(async (roleOverride) => {
    const role = roleOverride || user?.role;
    if (role !== 'MANAGER') {
      setAlertCount(0);
      return;
    }
    try {
      const data = await apiRequest('/api/alerts/count');
      setAlertCount(data.count || 0);
    } catch {
      // ignore transient error in badge refresh
    }
  }, [user?.role]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest('/api/auth/me')
      .then((data) => {
        setUser(data.user);
        return refreshAlertCount(data.user.role);
      })
      .catch(() => {
        setStoredToken('');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [refreshAlertCount]);

  async function login(email, password) {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshAlertCount(data.user.role);
    return data.user;
  }

  function logout() {
    setStoredToken('');
    setUser(null);
    setAlertCount(0);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, alertCount, refreshAlertCount }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
