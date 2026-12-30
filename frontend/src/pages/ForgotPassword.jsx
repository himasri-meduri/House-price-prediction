import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';

export default function ForgotPassword() {
  // Track the current step of the password reset process
  const [step, setStep] = useState(1);

  // Store the user's registered email address
  const [email, setEmail] = useState('');

  // Store the new password entered by the user
  const [newPassword, setNewPassword] = useState('');

  // Store the password entered again for confirmation
  const [confirmPassword, setConfirmPassword] = useState('');

  // Store error messages
  const [error, setError] = useState('');

  // Store success or information messages
  const [message, setMessage] = useState('');

  // Track whether an API request is in progress
  const [loading, setLoading] = useState(false);

  // Used to navigate to other pages
  const navigate = useNavigate();

  // Step 1: Verify the user's registered email address
  const verifyEmail = async (e) => {
    e.preventDefault();

    // Clear previous messages
    setError('');
    setMessage('');

    // Check whether the email field is empty
    if (!email.trim()) return setError('Please enter your email');

    // Start the loading state
    setLoading(true);

    try {
      // Send the email address to the backend for verification
      const { data } = await api.post('/auth/forgot-password', {
        email: email.trim(),
      });

      // Display the response received from the backend
      setMessage(data.message);

      // Move to the next step to enter a new password
      setStep(2);
    } catch (err) {
      // Display the backend error or a default error message
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      // Stop the loading state after the request is completed
      setLoading(false);
    }
  };

  // Step 2: Validate and update the user's password
  const resetPassword = async (e) => {
    e.preventDefault();

    // Clear previous messages
    setError('');
    setMessage('');

    // Check whether both password fields are filled
    if (!newPassword || !confirmPassword)
      return setError('Please fill both password fields');

    // Check whether the password contains at least 6 characters
    if (newPassword.length < 6)
      return setError('Password must be at least 6 characters');

    // Check whether both entered passwords match
    if (newPassword !== confirmPassword)
      return setError('Passwords do not match');

    // Start the loading state
    setLoading(true);

    try {
      // Send the email and new password to the backend
      const { data } = await api.post('/auth/reset-password', {
        email: email.trim(),
        newPassword,
      });

      // Display the password reset success message
      setMessage(data.message);

      // Redirect the user to the login page after 1.8 seconds
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      // Display the backend error or a default error message
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      // Stop the loading state after the request is completed
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center px-4 py-10 bg-brand-cream">
      <div className="auth-card">

        {/* LEFT SIDE: Display the house image and website branding */}
        <div className="relative hidden md:block">
          <img
            src="/login-house.jpg"
            alt="NivasValue"
            className="w-full h-full object-cover"
          />

          {/* Website logo and name */}
          <div className="absolute top-6 left-6 bg-white/90 backdrop-blur rounded-lg px-3 py-1.5 flex items-center gap-2 shadow">
            <span className="w-6 h-6 rounded bg-brand-green text-white grid place-items-center text-xs font-bold">
              N
            </span>

            <span className="text-sm font-semibold text-brand-green">
              NivasValue
            </span>
          </div>

          {/* Display the website tagline */}
          <p className="absolute bottom-5 left-6 text-sm font-medium text-white drop-shadow">
            Know what a home is worth before you negotiate.
          </p>

          {/* Add a gradient overlay to improve text visibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        </div>

        {/* RIGHT SIDE: Password reset form */}
        <div className="p-8 md:p-10 flex flex-col justify-center">

          {/* Page heading */}
          <h2 className="text-2xl font-bold text-gray-900">Forgot password</h2>

          {/* Display a different description based on the current step */}
          <p className="text-sm text-gray-500 mt-1 mb-6">
            {step === 1
              ? 'Enter your registered email to reset your password.'
              : 'Set a new password for your account.'}
          </p>

          {/* Display an error message when validation or API request fails */}
          {error && (
            <p className="text-red-500 text-sm mb-3 bg-red-50 border border-red-200 rounded p-2">
              {error}
            </p>
          )}

          {/* Display success or information messages */}
          {message && (
            <p className="text-green-700 text-sm mb-3 bg-green-50 border border-green-200 rounded p-2">
              {message}
            </p>
          )}

          {/* Show the email verification section in the first step */}
          {step === 1 ? (
            <>
              {/* Registered email input */}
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

              {/* Verify the email and continue to the next step */}
              <button
                disabled={loading}
                onClick={verifyEmail}
                className="w-full bg-brand-green hover:bg-brand-lightgreen text-white font-medium py-2.5 rounded-lg transition"
              >
                {loading ? 'Checking...' : 'Continue'}
              </button>
            </>
          ) : (
            // Show the new password form after email verification
            <>
              {/* New password input */}
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New password
              </label>

              <input
                type="password"
                autoComplete="new-password"
                placeholder="At least 6 characters"
                className="w-full border rounded-lg px-3 py-2.5 mb-4"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />

              {/* Confirm password input */}
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirm password
              </label>

              <input
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter new password"
                className="w-full border rounded-lg px-3 py-2.5 mb-5"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              {/* Submit the new password to the backend */}
              <button
                disabled={loading}
                onClick={resetPassword}
                className="w-full bg-brand-green hover:bg-brand-lightgreen text-white font-medium py-2.5 rounded-lg transition"
              >
                {loading ? 'Updating...' : 'Reset password'}
              </button>
            </>
          )}

          {/* Provide a link to return to the login page */}
          <p className="text-sm text-gray-600 mt-5 text-center">
            Remembered it?{' '}
            <Link to="/login" className="text-brand-green underline">
              Back to login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}