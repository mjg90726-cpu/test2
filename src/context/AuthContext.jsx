import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getMe } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    // Set default user for direct scanner access
    return {
      _id: 'test-coordinator',
      name: 'Test Coordinator',
      email: 'coordinator@test.local',
      role: 'coordinator',
      assignedEvents: []
    };
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Optional: try to fetch actual user data if token exists
    const token = localStorage.getItem('lakshya_token');
    if (token) {
      getMe()
        .then((u) => setUser(u))
        .catch(() => {
          localStorage.removeItem('lakshya_token');
          localStorage.removeItem('lakshya_user');
        });
    }
  }, []);

  const loginUser = useCallback((token, userData) => {
    localStorage.setItem('lakshya_token', token);
    localStorage.setItem('lakshya_user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('lakshya_token');
    localStorage.removeItem('lakshya_user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, loginUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
