import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService, genderService } from '../api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const fetchUser = useCallback(async () => {
    setAuthError('');
    try {
      const data = await authService.getMe();
      setUser(data.user);
      setStatus(data.status);
      return data;
    } catch (error) {
      if (error.status === 401) {
        await authService.logout(false);
        setUser(null);
        setStatus(null);
      } else {
        setAuthError(error.message);
      }
      throw error;
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      if (authService.isAuthenticated()) {
        try {
          await fetchUser();
        } catch {
          // Handled in fetchUser
        }
      }
      setLoading(false);
    };

    initAuth();
  }, [fetchUser]);

  const register = async (email, password) => {
    const data = await authService.register(email, password);
    setUser(data.user);
    setStatus({ isSet: false, isLocked: false, isRevealed: false });
    return data;
  };

  const login = async (email, password) => {
    const data = await authService.login(email, password);
    setUser(data.user);
    const statusData = await genderService.getMyStatus().catch(() => null);
    setStatus(statusData);
    return data;
  };

  const logout = async (allDevices = false) => {
    await authService.logout(allDevices);
    setUser(null);
    setStatus(null);
    setAuthError('');
  };

  const changePassword = async (currentPassword, newPassword) => {
    const data = await authService.changePassword(currentPassword, newPassword);
    if (data.user) setUser(data.user);
    return data;
  };

  const deleteAccount = async password => {
    await authService.deleteAccount(password);
    setUser(null);
    setStatus(null);
    setAuthError('');
  };

  const regenerateCodes = async () => {
    const data = await authService.regenerateCodes();
    if (data.doctorCode && data.revealCode) {
      setUser(prev => (prev ? { ...prev, doctorCode: data.doctorCode, revealCode: data.revealCode } : prev));
    }
    return data;
  };

  const refreshStatus = async () => {
    if (user) {
      const statusData = await genderService.getMyStatus();
      setStatus(statusData);
    }
  };

  const value = {
    user,
    status,
    loading,
    authError,
    retryAuth: async () => {
      setLoading(true);
      try {
        await fetchUser();
      } catch {
        // Expose authError in UI
      } finally {
        setLoading(false);
      }
    },
    isAuthenticated: !!user,
    register,
    login,
    logout,
    changePassword,
    deleteAccount,
    regenerateCodes,
    refreshStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
