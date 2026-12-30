import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Navigation bar component for the NivasValue application
export default function Navbar() {
  // Get the logged-in user and logout function from the authentication context
  const { user, logout } = useAuth();

  // Used to navigate between application pages
  const navigate = useNavigate();

  return (
    // Main navigation bar
    <header className="flex items-center justify-between px-6 py-4 bg-white shadow-sm">

      {/* Display the NivasValue logo and application name */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-brand-green text-white grid place-items-center font-bold">
          N
        </div>
        <span className="font-semibold text-brand-green text-lg">NivasValue</span>
      </div>

      {/* Show navigation links when a user is logged in */}
      {user ? (
        <nav className="flex items-center gap-6 text-sm text-gray-700">
          {/* Navigate to the house price estimation page */}
          <Link to="/estimate">Estimate</Link>

          {/* Navigate to the property comparison page */}
          <Link to="/compare">Compare</Link>

          {/* Navigate to the user's estimate history */}
          <Link to="/history">History</Link>

          {/* Navigate to the user's profile page */}
          <Link to="/profile">Profile</Link>

          {/* Display the logged-in user's name */}
          <span className="text-gray-500">User - {user.name}</span>

          {/* Log out the user and redirect to the login page */}
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="text-brand-rust"
          >
            Log out
          </button>
        </nav>
      ) : (
        // Show the login link when no user is logged in
        <Link to="/login" className="btn-primary">Log in</Link>
      )}
    </header>
  );
}