// Import routing components from React Router
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Import authentication provider and authentication hook
import { AuthProvider, useAuth } from './context/AuthContext';

// Import all application pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Estimate from './pages/Estimate';
import Result from './pages/Result';
import Compare from './pages/Compare';
import History from './pages/History';
import Profile from './pages/Profile';

// Import admin route protection and admin page
import AdminRoute from './components/AdminRoute';
import Admin from './pages/Admin';

// Protected component prevents users from accessing pages without logging in
function Protected({ children }) {
  // Get the logged-in user and loading status from AuthContext
  const { user, loading } = useAuth();

  // Show a loading message while checking the user's login status
  if (loading) return <div className="p-6">Loading...</div>;

  // If the user is not logged in, redirect them to the login page
  if (!user) return <Navigate to="/login" replace/>;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  // If the user is logged in, display the requested page
  return children;
}

// Main application component
export default function App() {
  return (
    // AuthProvider makes authentication details available throughout the app
    <AuthProvider>

      {/* BrowserRouter enables navigation between different pages */}
      <BrowserRouter>

        {/* Routes contains all the page navigation paths */}
        <Routes>

          {/* Public pages that can be accessed without logging in */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Protected pages that require user login */}
          <Route path="/estimate" element={<Protected><Estimate /></Protected>} />
          <Route path="/result" element={<Protected><Result /></Protected>} />
          <Route path="/result/:id" element={<Protected><Result /></Protected>} />
          <Route path="/compare" element={<Protected><Compare /></Protected>} />
          <Route path="/history" element={<Protected><History /></Protected>} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />

          {/* AdminRoute allows only authorized admin users to access this page */}
          <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}