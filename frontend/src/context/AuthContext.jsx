/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useContext } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('token'));
  
  // 1. Update initial state to also read the userRole from localStorage
  const [user, setUser] = useState(() => {
    const savedEmail = localStorage.getItem('userEmail');
    const savedRole = localStorage.getItem('userRole'); 
    const savedToken = localStorage.getItem('token');
    
    return savedToken && savedEmail 
      ? { email: savedEmail, role: savedRole || 'user' } 
      : null;
  });

  // 2. Update login to save the role into localStorage
  const login = (userData, authToken) => {
    localStorage.setItem('token', authToken);
    localStorage.setItem('userEmail', userData.email);
    localStorage.setItem('userRole', userData.role || 'user'); // Save the role
    
    setToken(authToken);
    setUser({ email: userData.email, role: userData.role || 'user' });
  };

  const logout = () => {
    localStorage.clear();
    setToken(null);
    setUser(null);
  };

  // 3. Create a handy shortcut variable to check for admin status
  const isAdmin = user?.role === 'admin';

  return (
    // 4. Pass isAdmin down through the provider so other components can use it
    <AuthContext.Provider value={{ user, token, isAdmin, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};