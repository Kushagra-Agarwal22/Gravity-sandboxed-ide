import { useState, useEffect, useCallback } from 'react';
import api from '../axiosInstance';

export interface User {
  id: number;
  email: string;
  name?: string;
  githubToken?: string;
}

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUser = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await api.get('/api/auth/me');
      setUser(res.data);
      setError(null);
    } catch (err: any) {
      console.error('Failed to fetch user profile:', err);
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = async (email: string, password: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.post('/api/auth/login', { email, password });
      localStorage.setItem('token', res.data.token);
      setUser(res.data.user);
      return true;
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Failed to login.';
      setError(errMsg);
      throw new Error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const register = async (email: string, password: string, name: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.post('/api/auth/register', { email, password, name });
      localStorage.setItem('token', res.data.token);
      setUser(res.data.user);
      return true;
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Failed to register.';
      setError(errMsg);
      throw new Error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const linkGitHubToken = async (token: string) => {
    try {
      setError(null);
      await api.post('/api/auth/github/link', { token });
      if (user) {
        setUser({ ...user, githubToken: token });
      }
      return true;
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Failed to link GitHub token.';
      setError(errMsg);
      throw new Error(errMsg);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setError(null);
  };

  return {
    user,
    loading,
    error,
    login,
    register,
    logout,
    linkGitHubToken,
    refreshUser: fetchUser,
  };
};
