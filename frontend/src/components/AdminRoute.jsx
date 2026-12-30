import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Component to protect admin-only pages
export default function AdminRoute({ children }) {
  // Get the logged-in user and loading status from the authentication context
  const { user, loading } = useAuth();

  // Wait until the authentication check is completed
  if (loading) return null;

  // Redirect to the login page if the user is not logged in or is not an admin
  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  // Allow access to the page if the user is an admin
  return children;
}