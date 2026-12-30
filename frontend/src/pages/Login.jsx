import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user'); // 'user' | 'admin'
  const [error, setError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const { login, setUser } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      return setError('Please enter both email and password');
    }

    try {
      const loggedInUser = await login(email.trim(), password, role);
      const finalRole = loggedInUser?.role || role;
      navigate(finalRole === 'admin' ? '/admin' : '/estimate');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'This email is not registered. Please create an account first.'
      );
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();

      const { data } = await api.post('/auth/google', { idToken });
      localStorage.setItem('nv_token', data.token);
      setUser(data.user);
      navigate('/estimate');
    } catch (err) {
      // Handle popup closed by user gracefully
      if (err?.code === 'auth/popup-closed-by-user') {
        setError('Google sign-in was cancelled.');
      } else {
        setError(err.response?.data?.message || 'Google login failed');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center px-4 py-10 bg-brand-cream">
      <div className="auth-card">
        {/* LEFT IMAGE PANEL */}
        <div className="relative hidden md:block">
          <img
            src="/house4.webp"
            alt="Modern house"
            className="w-full h-full object-cover"
          />
          <div className="absolute top-6 left-6 bg-white/90 backdrop-blur rounded-lg px-3 py-1.5 flex items-center gap-2 shadow">
            <span className="w-6 h-6 rounded bg-brand-green text-white grid place-items-center text-xs font-bold">
              N
            </span>
            <span className="text-sm font-semibold text-brand-green">
              NivasValue
            </span>
          </div>
          <p className="absolute bottom-5 left-6 text-sm font-medium text-white drop-shadow">
            Know what a home is worth before you negotiate.
          </p>
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        </div>

        {/* RIGHT FORM PANEL */}
        <div className="p-8 md:p-10 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-gray-900">Welcome back</h2>
          <p className="text-sm text-gray-500 mt-1 mb-5">
            Log in to continue your estimates.
          </p>

          {/* ROLE TOGGLE */}
          <div className="flex items-center gap-2 mb-5">
            <button
              type="button"
              onClick={() => {
                setRole('user');
                setError('');
              }}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                role === 'user'
                  ? 'bg-brand-green text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-brand-green'
              }`}
            >
              User
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('admin');
                setError('');
              }}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                role === 'admin'
                  ? 'bg-brand-green text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-brand-green'
              }`}
            >
              Admin
            </button>
          </div>

          {error && (
            <p className="text-red-500 text-sm mb-4 bg-red-50 border border-red-200 rounded p-2">
              {error}
            </p>
          )}

          {/* GOOGLE BUTTON — only shown for User role */}
          {role === 'user' && (
            <>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading}
                className="w-full flex items-center justify-center gap-3 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium py-2.5 rounded-lg transition disabled:opacity-60"
              >
                {/* Google G logo SVG */}
                <svg className="w-5 h-5" viewBox="0 0 48 48">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                {googleLoading ? 'Signing in...' : 'Continue with Google'}
              </button>

              <div className="flex items-center my-5">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="px-3 text-xs text-gray-400">or</span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>
            </>
          )}

          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input
            type="email"
            autoComplete="off"
            placeholder="you@example.com"
            className="w-full border rounded-lg px-3 py-2.5 mb-4"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label className="block text-sm font-medium text-gray-700 mb-1">
            Password
          </label>
          <input
            type="password"
            autoComplete="new-password"
            placeholder="Enter your password"
            className="w-full border rounded-lg px-3 py-2.5 mb-2"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="text-right text-xs mb-5">
            <Link
              to="/forgot-password"
              className="text-brand-green hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <button
            onClick={submit}
            className="w-full bg-brand-green hover:bg-brand-lightgreen text-white font-medium py-2.5 rounded-lg transition"
          >
            Log in{role === 'admin' ? ' as Admin' : ''}
          </button>

          {role === 'user' && (
            <p className="text-sm text-gray-600 mt-5 text-center">
              New here?{' '}
              <Link to="/register" className="text-brand-green underline">
                Create a free account
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}