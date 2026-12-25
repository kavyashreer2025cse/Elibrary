import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('social-elibrary-token') || '');
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadCount = useCallback(async () => {
    const currentToken = localStorage.getItem('social-elibrary-token');
    if (!currentToken) {
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications?limit=1');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore silent poll failure
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadSession = async () => {
      const storedToken = localStorage.getItem('social-elibrary-token');
      if (!storedToken) {
        if (active) setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/auth/me');
        if (active) {
          setUser(data.user);
          fetchUnreadCount();
        }
      } catch {
        localStorage.removeItem('social-elibrary-token');
        if (active) {
          setToken('');
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadSession();
    return () => {
      active = false;
    };
  }, [fetchUnreadCount]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('social-elibrary-token', data.token);
    setToken(data.token);
    setUser(data.user);
    fetchUnreadCount();
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('social-elibrary-token', data.token);
    setToken(data.token);
    setUser(data.user);
    setUnreadCount(0);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('social-elibrary-token');
    setToken('');
    setUser(null);
    setUnreadCount(0);
  };

  const updateUser = (updated) => {
    setUser((prev) => (prev ? { ...prev, ...updated } : updated));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        unreadCount,
        setUnreadCount,
        refreshUnread: fetchUnreadCount,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
