// Import useState to manage form values and error messages.
import { useState } from 'react';

// Import Link for navigation and useNavigate for redirecting after registration.
import { Link, useNavigate } from 'react-router-dom';

// Import Firebase function to open Google sign-in popup.
import { signInWithPopup } from 'firebase/auth';

// Import API configuration for sending requests to the backend.
import api from '../api';

// Import authentication functions and user details from AuthContext.
import { useAuth } from '../context/AuthContext';

// Import Firebase authentication and Google login provider.
import { auth, googleProvider } from '../firebase';

export default function Register() {
  // Store the values entered in the registration form.
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  // Store error messages to display when registration fails.
  const [error, setError] = useState('');

  // Track whether Google registration is currently in progress.
  const [googleLoading, setGoogleLoading] = useState(false);

  // Get registration and user update functions from the authentication context.
  const { register, setUser } = useAuth();

  // Used to navigate to another page after successful registration.
  const navigate = useNavigate();

  // Handle registration using name, email and password.
  const submit = async (e) => {
    // Prevent the browser from refreshing the page.
    e.preventDefault();

    // Clear any previous error message.
    setError('');

    // Check whether the required fields are filled.
    if (!name.trim() || !email.trim() || !password) {
      return setError('Please fill in all fields');
    }

    // Check whether the password has at least 6 characters.
    if (password.length < 6) {
      return setError('Password must be at least 6 characters');
    }

    // Check whether both password fields contain the same value.
    if (password !== confirm) {
      return setError('Passwords do not match');
    }

    try {
      // Send the user's details to the backend for registration.
      await register(name.trim(), email.trim(), password);

      // Redirect to the estimate page after successful registration.
      navigate('/estimate');
    } catch (err) {
      // Display the backend error message or a default error message.
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  // Handle registration using a Google account.
  const handleGoogleRegister = async () => {
    // Clear previous errors and show the loading state.
    setError('');
    setGoogleLoading(true);

    try {
      // Open the Google sign-in popup using Firebase.
      const result = await signInWithPopup(auth, googleProvider);

      // Get the Firebase ID token of the signed-in Google user.
      const idToken = await result.user.getIdToken();

      // Send the Google ID token to the backend for verification.
      const { data } = await api.post('/auth/google', { idToken });

      // Store the authentication token in local storage.
      localStorage.setItem('nv_token', data.token);

      // Update the logged-in user's details in the authentication context.
      setUser(data.user);

      // Redirect to the estimate page after successful Google registration.
      navigate('/estimate');
    } catch (err) {
      // Show a message if the user closes the Google login popup.
      if (err?.code === 'auth/popup-closed-by-user') {
        setError('Google sign-up was cancelled.');
      } else {
        // Display the backend error or a default Google registration error.
        setError(err.response?.data?.message || 'Google sign-up failed');
      }
    } finally {
      // Stop the loading state whether registration succeeds or fails.
      setGoogleLoading(false);
    }
  };

  return (
    // Main container that centers the registration card on the screen.
    <div className="min-h-screen grid place-items-center px-4 py-10 bg-brand-cream">
      <div className="auth-card">

        {/* LEFT IMAGE PANEL */}
        <div className="relative hidden md:block">
          {/* Display the house image on the left side of the registration page. */}
          <img
            src="/house4.webp"
            alt="Modern house"
            className="w-full h-full object-cover"
          />

          {/* Display the NivasValue logo over the house image. */}
          <div className="absolute top-6 left-6 bg-white/90 backdrop-blur rounded-lg px-3 py-1.5 flex items-center gap-2 shadow">
            <span className="w-6 h-6 rounded bg-brand-green text-white grid place-items-center text-xs font-bold">
              N
            </span>
            <span className="text-sm font-semibold text-brand-green">
              NivasValue
            </span>
          </div>

          {/* Display a short message at the bottom of the image. */}
          <p className="absolute bottom-5 left-6 text-sm font-medium text-white drop-shadow">
            Know what a home is worth before you negotiate.
          </p>

          {/* Add a dark gradient overlay to make the text easier to read. */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        </div>

        {/* RIGHT FORM PANEL */}
        <div className="p-8 md:p-10 flex flex-col justify-center">

          {/* Registration page heading and description. */}
          <h2 className="text-2xl font-bold text-gray-900">Create account</h2>
          <p className="text-sm text-gray-500 mt-1 mb-6">
            Enter your details to continue
          </p>

          {/* Display an error message when registration fails. */}
          {error && (
            <p className="text-red-500 text-sm mb-4 bg-red-50 border border-red-200 rounded p-2">
              {error}
            </p>
          )}

          {/* CONTINUE WITH GOOGLE (Firebase) */}
          <button
            type="button"
            onClick={handleGoogleRegister}
            disabled={googleLoading}
            className="w-full flex items-center justify-center gap-3 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium py-2.5 rounded-lg transition disabled:opacity-60"
          >
            {/* Google logo displayed using SVG paths. */}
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

            {/* Change the button text while Google registration is processing. */}
            {googleLoading ? 'Signing in...' : 'Continue with Google'}
          </button>

          {/* Separator between Google registration and manual registration. */}
          <div className="flex items-center my-5">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="px-3 text-xs text-gray-400">or</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* Full name input field. */}
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Full name
          </label>
          <input
            type="text"
            placeholder="Your name"
            className="w-full border rounded-lg px-3 py-2.5 mb-4"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          {/* Email input field. */}
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input
            type="email"
            placeholder="you@example.com"
            className="w-full border rounded-lg px-3 py-2.5 mb-4"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {/* Password input field. */}
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Password
          </label>
          <input
            type="password"
            placeholder="Create a password (min 6 characters)"
            className="w-full border rounded-lg px-3 py-2.5 mb-4"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {/* Confirm password input field. */}
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Confirm password
          </label>
          <input
            type="password"
            placeholder="Re-enter password"
            className="w-full border rounded-lg px-3 py-2.5 mb-5"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />

          {/* Submit the registration details. */}
          <button
            onClick={submit}
            className="w-full bg-brand-green hover:bg-brand-lightgreen text-white font-medium py-2.5 rounded-lg transition"
          >
            Register
          </button>

          {/* Provide a link for users who already have an account. */}
          <p className="text-sm text-gray-600 mt-5 text-center">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-green underline">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}