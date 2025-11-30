import { createContext, useContext, useState, useEffect } from 'react';
import { login, register, getCurrentUser } from '../services/auth';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    // Check if user is logged in on mount
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const userData = await getCurrentUser();
      setUser(userData);
    } catch (error) {
      // Token invalid, clear it
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (email, password) => {
    try {
      const response = await login(email, password);
      setToken(response.access_token);
      setUser(response.user);
      localStorage.setItem('token', response.access_token);
      toast.success('Logged in successfully!');
      return response;
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
      throw error;
    }
  };

  // Overload: handle OAuth login with token object
  const handleOAuthLogin = (response) => {
    if (response && response.access_token) {
      setToken(response.access_token);
      setUser(response.user);
      localStorage.setItem('token', response.access_token);
    } else if (response && typeof response === 'object' && response.user) {
      // If token is already set, just update user
      setUser(response.user);
    }
  };

  const handleRegister = async (email, username, password, fullName) => {
    try {
      const response = await register(email, username, password, fullName);
      toast.success('Account created! Please login.');
      return response;
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
      throw error;
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    toast.success('Logged out successfully');
    // Navigation will be handled by ProtectedRoute redirecting to /login
    window.location.href = '/login';
  };

  const value = {
    user,
    token,
    loading,
    login: handleLogin,
    oauthLogin: handleOAuthLogin,
    register: handleRegister,
    logout: handleLogout,
    isAuthenticated: !!user && !!token,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

