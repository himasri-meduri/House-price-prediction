
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Component to protect admin-only pages.
export default function AdminRoute({ children }) {
  // Get the logged-in user and loading status from the authentication context.
  const { user, loading } = useAuth();

  // Display a loading message while checking the user's login status.
  if (loading) return <div className="p-6">Loading...</div>;

  // Redirect to the login page if the user is not logged in.
  if (!user) return <Navigate to="/login" replace />;

  // Redirect normal users to the estimate page if they try to access admin pages.
  if (user.role !== 'admin') return <Navigate to="/estimate" replace />;

  // Allow access to the page if the logged-in user is an admin.
  return children;
}
