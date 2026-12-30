import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const verifyEmail = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!email.trim()) return setError('Please enter your email');

    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', {
        email: email.trim(),
      });
      setMessage(data.message);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!newPassword || !confirmPassword)
      return setError('Please fill both password fields');
    if (newPassword.length < 6)
      return setError('Password must be at least 6 characters');
    if (newPassword !== confirmPassword)
      return setError('Passwords do not match');

    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: email.trim(),
        newPassword,
      });
      setMessage(data.message);
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center px-4 py-10 bg-brand-cream">
      <div className="auth-card">
        <div className="relative hidden md:block">
          <img
            src="/login-house.jpg"
            alt="NivasValue"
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

        <div className="p-8 md:p-10 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-gray-900">Forgot password</h2>
          <p className="text-sm text-gray-500 mt-1 mb-6">
            {step === 1
              ? 'Enter your registered email to reset your password.'
              : 'Set a new password for your account.'}
          </p>

          {error && (
            <p className="text-red-500 text-sm mb-3 bg-red-50 border border-red-200 rounded p-2">
              {error}
            </p>
          )}
          {message && (
            <p className="text-green-700 text-sm mb-3 bg-green-50 border border-green-200 rounded p-2">
              {message}
            </p>
          )}

          {step === 1 ? (
            <>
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
              <button
                disabled={loading}
                onClick={verifyEmail}
                className="w-full bg-brand-green hover:bg-brand-lightgreen text-white font-medium py-2.5 rounded-lg transition"
              >
                {loading ? 'Checking...' : 'Continue'}
              </button>
            </>
          ) : (
            <>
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

              <button
                disabled={loading}
                onClick={resetPassword}
                className="w-full bg-brand-green hover:bg-brand-lightgreen text-white font-medium py-2.5 rounded-lg transition"
              >
                {loading ? 'Updating...' : 'Reset password'}
              </button>
            </>
          )}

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