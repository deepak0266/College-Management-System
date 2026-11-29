import { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, profile: null, loading: true });

  useEffect(() => {
    if (!localStorage.getItem('token')) return setState((s) => ({ ...s, loading: false }));
    api
      .get('/auth/me')
      .then(({ data }) => setState({ ...data, loading: false }))
      .catch(() => {
        localStorage.removeItem('token');
        setState({ user: null, profile: null, loading: false });
      });
  }, []);

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    setState({ user: data.user, profile: data.profile, loading: false });
    return data.user;
  }

  function logout() {
    localStorage.removeItem('token');
    setState({ user: null, profile: null, loading: false });
  }

  const updateUser = (patch) => setState((s) => ({ ...s, user: { ...s.user, ...patch } }));

  return <AuthContext.Provider value={{ ...state, login, logout, updateUser }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
