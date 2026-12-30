import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="flex items-center justify-between px-6 py-4 bg-white shadow-sm">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-brand-green text-white grid place-items-center font-bold">
          N
        </div>
        <span className="font-semibold text-brand-green text-lg">NivasValue</span>
      </div>

      {user ? (
        <nav className="flex items-center gap-6 text-sm text-gray-700">
          <Link to="/estimate">Estimate</Link>
          <Link to="/compare">Compare</Link>
          <Link to="/history">History</Link>
          <Link to="/profile">Profile</Link>
          <span className="text-gray-500">User - {user.name}</span>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="text-brand-rust"
          >
            Log out
          </button>
        </nav>
      ) : (
        <Link to="/login" className="btn-primary">Log in</Link>
      )}
    </header>
  );
}