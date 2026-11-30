import { createContext, useContext, useState, useEffect } from 'react';
import { setToken } from '../api/api';
import { login, register, me } from '../api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loginUser = async (email, password) => {
    const response = await login({ email, password });
    return response;
  };

  const registerUser = async (name, email, password) => {
    const response = await register({ name, email, password });
    return response;
  };

  const loginUserHandler = async (email, password) => {
    const data = await login({ email, password });
    return data;
  };

  const registerUserHandler = async (name, email, password) => {
    const data = await register({ name, email, password });
    return data;
  };

  const handleLogin = async ({ email, password }) => {
    setError(null);
    try {
      const data = await login({ email, password });
      setToken(data.token);
      const userData = await me();
      setUser(userData);
      localStorage.setItem('token', data.token);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Login failed';
      setError(message);
      return { success: false, message };
    }
  };

  const handleRegister = async ({ name, email, password }) => {
    setError(null);
    try {
      const data = await register({ name, email, password });
      // Register returns user data, not token - need to login to get token
      const loginData = await login({ email, password });
      setToken(loginData.token);
      const userData = await me();
      setUser(userData);
      localStorage.setItem('token', loginData.token);
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed';
      setError(message);
      return { success: false, message };
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
  };

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
      me().then((userData) => {
        setUser(userData);
        setLoading(false);
      }).catch(() => {
        setToken(null);
        localStorage.removeItem('token');
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, login: handleLogin, register: handleRegister, logout, loading, error, setError }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};