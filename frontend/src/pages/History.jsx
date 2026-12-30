
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { exportEstimatePDF } from '../utils/exportPdf';

export default function History() {
  // Get the logged-in user's details and logout function.
  const { user, logout } = useAuth();

  // Used to navigate between pages.
  const navigate = useNavigate();

  // Stores all the user's previous estimates.
  const [history, setHistory] = useState([]);

  // Controls whether all estimates or only saved estimates are displayed.
  const [filter, setFilter] = useState('all'); // 'all' | 'saved'

  // Tracks whether the history data is still loading.
  const [loading, setLoading] = useState(true);

  // Stores error messages if an operation fails.
  const [error, setError] = useState('');

  // Fetch all previous estimates of the logged-in user.
  const loadHistory = () => {
    setLoading(true);

    api
      .get('/estimate/history')
      .then((r) => setHistory(r.data || []))
      .catch((e) =>
        setError(e.response?.data?.message || 'Failed to load history')
      )
      .finally(() => setLoading(false));
  };

  // Load the estimate history when the page opens.
  useEffect(() => {
    loadHistory();
  }, []);

  // Log out the user and redirect to the login page.
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Delete an estimate using its ID.
  const handleDelete = async (id) => {
    try {
      await api.delete(`/estimate/${id}`);

      // Remove the deleted estimate from the displayed list.
      setHistory((prev) => prev.filter((e) => e._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete estimate');
    }
  };

  // Save or unsave an estimate.
  const handleToggleSave = async (id) => {
    try {
      const { data } = await api.patch(`/estimate/${id}/save`);

      // Update the saved status of the selected estimate.
      setHistory((prev) =>
        prev.map((e) => (e._id === id ? { ...e, saved: data.saved } : e))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update saved status');
    }
  };

  // Convert the date into a readable format.
  const formatDate = (d) =>
    new Date(d).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  // Convert the estimated price into lakhs.
  const priceL = (n) => `₹${(Number(n) / 100000).toFixed(1)} L`;

  // Display the full prediction model name.
  const modelLabel = (m) => (m === 'Gradient' ? 'Gradient Boosting' : m || 'Gradient');

  // Count how many estimates are saved.
  const savedCount = history.filter((e) => e.saved).length;

  // Display all estimates or only the saved estimates based on the selected filter.
  const visible =
    filter === 'saved' ? history.filter((e) => e.saved) : history;

  return (
    <div className="min-h-screen bg-brand-cream">
      {/* Navigation bar */}
      <header className="bg-white border-b px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded bg-brand-green text-white grid place-items-center font-bold">
            N
          </span>
          <span className="font-serif text-lg font-semibold text-gray-900">
            NivasValue
          </span>
        </div>

        {/* Navigation links to other pages */}
        <nav className="flex items-center gap-8 text-sm">
          <Link to="/estimate" className="text-gray-500 hover:text-gray-800">
            Estimate
          </Link>
          <Link to="/compare" className="text-gray-500 hover:text-gray-800">
            Compare
          </Link>

          {/* Highlight the currently active History page */}
          <button className="text-orange-700 font-medium border-b-2 border-orange-700 pb-0.5">
            History
          </button>

          <Link to="/profile" className="text-gray-500 hover:text-gray-800">
            Profile
          </Link>
        </nav>

        {/* Display the user's name and logout option */}
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-700">
            User · {user?.name?.toLowerCase() || 'user'}
          </span>
          <button onClick={handleLogout} className="text-gray-500 hover:text-red-600">
            Log out
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">

        {/* Display an error message if any operation fails */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        {/* Page heading and estimate filters */}
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl font-bold text-gray-900">
              Your estimates
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Every estimate you have made. Saved ones are marked with a star.
            </p>
          </div>

          {/* Filter buttons for all and saved estimates */}
          <div className="inline-flex bg-gray-100 rounded-lg p-1 text-xs font-medium">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-md transition ${
                filter === 'all'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              All ({history.length})
            </button>
            <button
              onClick={() => setFilter('saved')}
              className={`px-4 py-2 rounded-md transition ${
                filter === 'saved'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              Saved ({savedCount})
            </button>
          </div>
        </div>

        {/* Show loading message, empty message, or estimate history */}
        {loading ? (
          <p className="text-sm text-gray-500">Loading estimates...</p>
        ) : visible.length === 0 ? (
          // Display a message when there are no estimates to show.
          <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-500">
            {filter === 'saved'
              ? 'No saved estimates yet.'
              : 'No estimates yet.'}{' '}
            <Link to="/estimate" className="text-brand-green underline">
              Create one
            </Link>
          </div>
        ) : (
          // Display each estimate with its details and available actions.
          <div className="space-y-3">
            {visible.map((item) => (
              <div
                key={item._id}
                className="bg-white rounded-xl border px-6 py-4 flex items-center justify-between gap-4"
              >
                {/* Left side: saved status and property information */}
                <div>
                  <div className="flex items-center gap-2">
                    {item.saved && (
                      <span className="text-orange-500 text-sm" title="Saved">
                        ★
                      </span>
                    )}
                    <p className="text-sm font-semibold text-gray-900">
                      {item.bedrooms} BHK, {item.locality}
                    </p>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {formatDate(item.createdAt)} · {item.city} ·{' '}
                    {Number(item.area).toLocaleString()} sq ft ·{' '}
                    {modelLabel(item.model)}
                  </p>
                </div>

                {/* Right side: price and estimate actions */}
                <div className="flex items-center gap-5 text-sm">
                  {/* Display the predicted property price */}
                  <span className="font-bold text-gray-900">
                    {priceL(item.estimatedPrice)}
                  </span>

                  {/* Open the detailed result page for this estimate */}
                  <button
                    onClick={() => navigate(`/result/${item._id}`)}
                    className="text-gray-700 hover:text-brand-green font-medium"
                  >
                    View
                  </button>

                  {/* Download the estimate as a PDF */}
                  <button
                    onClick={() => exportEstimatePDF(item, user)}
                    className="text-gray-700 hover:text-brand-green font-medium"
                  >
                    PDF
                  </button>

                  {/* Open the comparison page with this estimate preselected */}
                  <Link
                    to="/compare"
                    state={{ preselectId: item._id }}
                    className="text-gray-700 hover:text-brand-green font-medium"
                  >
                    Compare
                  </Link>

                  {/* Change the saved status of this estimate */}
                  <button
                    onClick={() => handleToggleSave(item._id)}
                    className="text-orange-600 hover:underline font-medium text-xs"
                    title="Toggle saved"
                  >
                    {item.saved ? 'Unsave' : 'Save'}
                  </button>

                  {/* Delete this estimate from the history */}
                  <button
                    onClick={() => handleDelete(item._id)}
                    className="text-red-600 hover:underline font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
