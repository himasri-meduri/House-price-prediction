import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';

// Create a context to share authentication details across components
const AuthContext = createContext();

// Provider component to manage user authentication
export function AuthProvider({ children }) {
  // Store the logged-in user's details
  const [user, setUser] = useState(null);

  // Track whether the authentication check is still in progress
  const [loading, setLoading] = useState(true);

  // Check the user's login status when the application loads
  useEffect(() => {
    // Get the saved authentication token from local storage
    const token = localStorage.getItem('nv_token');

    // Stop loading if no token is available
    if (!token) return setLoading(false);

    // Request the current user's details using the saved token
    api
      .get('/auth/me')
      .then((r) => setUser(r.data))

      // Remove the saved token if the request fails
      .catch(() => localStorage.removeItem('nv_token'))

      // Stop loading after the authentication check is completed
      .finally(() => setLoading(false));
  }, []);

  // Function to log in an existing user
  const login = async (email, password, role = 'user') => {
    // Send login details to the backend
    const { data } = await api.post('/auth/login', { email, password, role });

    // Store the received authentication token
    localStorage.setItem('nv_token', data.token);

    // Update the logged-in user's details
    setUser(data.user);

    // Return the user details
    return data.user;
  };

  // Function to register a new user
  const register = async (name, email, password, role = 'user') => {
    // Send registration details to the backend
    const { data } = await api.post('/auth/register', { name, email, password, role });

    // Store the received authentication token
    localStorage.setItem('nv_token', data.token);

    // Update the user details after successful registration
    setUser(data.user);

    // Return the registered user's details
    return data.user;
  };

  // Function to log out the current user
  const logout = () => {
    // Remove the authentication token from local storage
    localStorage.removeItem('nv_token');

    // Clear the user details from the application
    setUser(null);
  };

  return (
    // Share authentication details and functions with child components
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to access authentication context in other components
export const useAuth = () => useContext(AuthContext);