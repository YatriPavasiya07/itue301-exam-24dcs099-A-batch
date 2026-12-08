import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const empty = { user: null, token: null, role: null };

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('auth')) || empty;
    } catch {
      return empty;
    }
  });

  const login = (token, user) => {
    const next = { user, token, role: user.role };
    setAuth(next);
    localStorage.setItem('auth', JSON.stringify(next));
  };

  const logout = () => {
    setAuth(empty);
    localStorage.removeItem('auth');
  };

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}