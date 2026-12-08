import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const savedToken = localStorage.getItem('medislot_token');
    const savedUser = localStorage.getItem('medislot_user');
    if (savedToken && savedUser) {
      const parsedUser = JSON.parse(savedUser);
      return {
        user: parsedUser,
        token: savedToken,
        role: parsedUser.role,
      };
    }
    return { user: null, token: null, role: null };
  });

  const login = (userData, token) => {
    localStorage.setItem('medislot_token', token);
    localStorage.setItem('medislot_user', JSON.stringify(userData));
    setAuth({
      user: userData,
      token,
      role: userData.role,
    });
  };

  const logout = () => {
    localStorage.removeItem('medislot_token');
    localStorage.removeItem('medislot_user');
    setAuth({ user: null, token: null, role: null });
  };

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
