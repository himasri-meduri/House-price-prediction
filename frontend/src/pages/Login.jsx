
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

export default function Login() {
  // Store the email and password entered by the user.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Store the selected login role (User or Admin).
  const [role, setRole] = useState('user'); // 'user' | 'admin'

  // Store error messages when login fails.
  const [error, setError] = useState('');

  // Track the loading status of Google login.
  const [googleLoading, setGoogleLoading] = useState(false);

  // Get login and user update functions from the authentication context.
  const { login, setUser } = useAuth();

  // Used to navigate to other pages after successful login.
  const navigate = useNavigate();

  // Handle normal email and password login.
  const submit = async (e) => {
    e.preventDefault();

    // Clear any previous error message.
    setError('');

    // Check whether both email and password are entered.
    if (!email || !password) {
      return setError('Please enter both email and password');
    }

    try {
      // Verify the login details using the authentication context.
      const loggedInUser = await login(email.trim(), password, role);

      // Get the actual role returned by the backend.
      const finalRole = loggedInUser?.role || role;

      // Redirect the user based on their role.
      navigate(finalRole === 'admin' ? '/admin' : '/estimate');
    } catch (err) {
      // Display the backend error message or a default error message.
      setError(
        err.response?.data?.message ||
          'This email is not registered. Please create an account first.'
      );
    }
  };

  // Handle login using a Google account.
  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);

    try {
      // Open the Google sign-in popup.
      const result = await signInWithPopup(auth, googleProvider);

      // Get the Firebase ID token after successful Google authentication.
      const idToken = await result.user.getIdToken();

      // Send the ID token to the backend for verification.
      const { data } = await api.post('/auth/google', { idToken });

      // Store the backend authentication token in local storage.
      localStorage.setItem('nv_token', data.token);

      // Update the logged-in user's details in the authentication context.
      setUser(data.user);

      // Redirect the user to the estimate page.
      navigate('/estimate');
    } catch (err) {
      // Handle popup closed by user gracefully.
      if (err?.code === 'auth/popup-closed-by-user') {
        setError('Google sign-in was cancelled.');
      } else {
        // Display an appropriate error if Google login fails.
        setError(err.response?.data?.message || 'Google login failed');
      }
    } finally {
      // Stop the loading state whether login succeeds or fails.
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center px-4 py-10 bg-brand-cream">
      <div className="auth-card">

        {/* LEFT IMAGE PANEL: Display the house image and website branding */}
        <div className="relative hidden md:block">
          <img
            src="/house4.webp"
            alt="Modern house"
            className="w-full h-full object-cover"
          />

          {/* Display the NivasValue logo over the image */}
          <div className="absolute top-6 left-6 bg-white/90 backdrop-blur rounded-lg px-3 py-1.5 flex items-center gap-2 shadow">
            <span className="w-6 h-6 rounded bg-brand-green text-white grid place-items-center text-xs font-bold">
              N
            </span>
            <span className="text-sm font-semibold text-brand-green">
              NivasValue
            </span>
          </div>

          {/* Display a short message at the bottom of the image */}
          <p className="absolute bottom-5 left-6 text-sm font-medium text-white drop-shadow">
            Know what a home is worth before you negotiate.
          </p>

          {/* Add a gradient overlay to improve text visibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        </div>

        {/* RIGHT FORM PANEL: Login form and authentication options */}
        <div className="p-8 md:p-10 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-gray-900">Welcome back</h2>
          <p className="text-sm text-gray-500 mt-1 mb-5">
            Log in to continue your estimates.
          </p>

          {/* ROLE TOGGLE: Allow the user to select User or Admin login */}
          <div className="flex items-center gap-2 mb-5">
            <button
              type="button"
              onClick={() => {
                // Select User login and clear previous errors.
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
                // Select Admin login and clear previous errors.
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

          {/* Display an error message when authentication fails */}
          {error && (
            <p className="text-red-500 text-sm mb-4 bg-red-50 border border-red-200 rounded p-2">
              {error}
            </p>
          )}

          {/* GOOGLE LOGIN: Available only when User role is selected */}
          {role === 'user' && (
            <>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading}
                className="w-full flex items-center justify-center gap-3 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium py-2.5 rounded-lg transition disabled:opacity-60"
              >
                {/* Google G logo using SVG paths */}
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

                {/* Change button text while Google login is processing */}
                {googleLoading ? 'Signing in...' : 'Continue with Google'}
              </button>

              {/* Separator between Google login and email login */}
              <div className="flex items-center my-5">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="px-3 text-xs text-gray-400">or</span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>
            </>
          )}

          {/* Email input field */}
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

          {/* Password input field */}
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

          {/* Link to the forgot password page */}
          <div className="text-right text-xs mb-5">
            <Link
              to="/forgot-password"
              className="text-brand-green hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          {/* Submit the email and password login form */}
          <button
            onClick={submit}
            className="w-full bg-brand-green hover:bg-brand-lightgreen text-white font-medium py-2.5 rounded-lg transition"
          >
            Log in{role === 'admin' ? ' as Admin' : ''}
          </button>

          {/* Show the registration link only for User login */}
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
