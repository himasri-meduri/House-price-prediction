import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { exportEstimatePDF } from '../utils/exportPdf';

export default function Compare() {
  // Get the logged-in user's details and logout function
  const { user, logout } = useAuth();

  // Used to navigate between pages
  const navigate = useNavigate();

  // Get the data passed from the previous page
  const location = useLocation();

  // Get the estimate ID that needs to be selected automatically, if provided
  const preselectId = location.state?.preselectId;

  // Store all previously saved property estimates
  const [history, setHistory] = useState([]);

  // Store the IDs of the estimates selected for comparison
  const [selectedIds, setSelectedIds] = useState([]);

  // Track whether the estimate history is still loading
  const [loading, setLoading] = useState(true);

  // Store any error message that occurs while loading estimates
  const [error, setError] = useState('');

  // Load the user's saved estimates when the page opens
  useEffect(() => {
    setLoading(true);

    api
      .get('/estimate/history')
      .then((r) => {
        // Get the estimate list from the API response
        const list = r.data || [];
        setHistory(list);

        if (list.length > 0) {
          // If a particular estimate was passed, select it and up to two other estimates
          if (preselectId && list.some((e) => e._id === preselectId)) {
            const others = list
              .filter((e) => e._id !== preselectId)
              .slice(0, 2)
              .map((e) => e._id);

            // Add the selected estimate along with the other estimates
            setSelectedIds([preselectId, ...others]);
          } else {
            // Otherwise, automatically select the first three saved estimates
            setSelectedIds(list.slice(0, 3).map((e) => e._id));
          }
        }
      })
      .catch((e) =>
        // Display the API error message or a default message
        setError(e.response?.data?.message || 'Failed to load estimates')
      )
      .finally(() => setLoading(false));
  }, [preselectId]);

  // Log out the user and redirect to the login page
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Select or remove an estimate from the comparison list
  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      // If already selected, remove the estimate
      if (prev.includes(id)) return prev.filter((x) => x !== id);

      // Allow a maximum of three estimates for comparison
      // If three are already selected, remove the oldest selection
      if (prev.length >= 3) return [...prev.slice(1), id];

      // Otherwise, add the new estimate to the selected list
      return [...prev, id];
    });
  };

  // Get the complete estimate details for the selected IDs
  const selected = selectedIds
    .map((id) => history.find((e) => e._id === id))
    .filter(Boolean);

  // Convert the date into a readable format such as 30 Dec 2026
  const formatDate = (d) =>
    new Date(d).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  // Convert the estimated price into lakhs
  const priceL = (n) => `₹${(Number(n) / 100000).toFixed(1)} L`;

  // Calculate the estimated price per square foot
  const perSqft = (e) =>
    `₹${Math.round(
      Number(e.estimatedPrice) / (Number(e.area) || 1)
    ).toLocaleString('en-IN')}`;

  return (
    <div className="min-h-screen bg-brand-cream">
      {/* Navigation bar */}
      <header className="bg-white border-b px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Website logo */}
          <span className="w-8 h-8 rounded bg-brand-green text-white grid place-items-center font-bold">
            N
          </span>

          {/* Website name */}
          <span className="font-serif text-lg font-semibold text-gray-900">
            NivasValue
          </span>
        </div>

        {/* Navigation links */}
        <nav className="flex items-center gap-8 text-sm">
          <Link to="/estimate" className="text-gray-500 hover:text-gray-800">
            Estimate
          </Link>

          {/* Highlight the current Compare page */}
          <button className="text-orange-700 font-medium border-b-2 border-orange-700 pb-0.5">
            Compare
          </button>

          <Link to="/history" className="text-gray-500 hover:text-gray-800">
            History
          </Link>

          <Link to="/profile" className="text-gray-500 hover:text-gray-800">
            Profile
          </Link>
        </nav>

        {/* Display the logged-in user's name and logout option */}
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-700">User: {user?.name || 'User'}</span>

          <button
            onClick={handleLogout}
            className="text-gray-500 hover:text-red-600"
          >
            Log out
          </button>
        </div>
      </header>

      {/* Main page content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Display an error message if loading fails */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        {/* Show loading message while fetching estimates */}
        {loading ? (
          <p className="text-sm text-gray-500">Loading estimates...</p>
        ) : history.length === 0 ? (
          // Show this message when there are no saved estimates
          <div className="bg-white rounded-xl border p-6 text-sm text-gray-500">
            No predictions saved yet.{' '}
            <Link to="/estimate" className="text-brand-green underline">
              Create an estimate first
            </Link>
          </div>
        ) : (
          <>
            {/* Comparison table showing the selected property details */}
            <div className="bg-white rounded-xl border p-5 overflow-x-auto mb-8">
              {selected.length < 2 ? (
                // At least two estimates are needed for comparison
                <p className="text-sm text-gray-500 py-4">
                  Select at least <strong>2</strong> predictions from the history
                  below to compare side by side (max 3).
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs uppercase">
                      <th className="text-left py-2 w-32"></th>

                      {/* Create a column for each selected property */}
                      {selected.map((e, i) => (
                        <th
                          key={e._id}
                          className="text-left py-2 text-orange-700 font-medium uppercase"
                        >
                          Home {String.fromCharCode(65 + i)}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y text-gray-800">
                    {/* Display the locality and city of each property */}
                    <CompareRow
                      label="Locality"
                      values={selected.map((e) =>
                        [e.locality, e.city].filter(Boolean).join(', ')
                      )}
                    />

                    {/* Display the property area */}
                    <CompareRow
                      label="Area"
                      values={selected.map(
                        (e) => `${Number(e.area).toLocaleString()} sq ft`
                      )}
                    />

                    {/* Display the number of bedrooms and bathrooms */}
                    <CompareRow
                      label="Bed / Bath"
                      values={selected.map(
                        (e) => `${e.bedrooms} / ${e.bathrooms}`
                      )}
                    />

                    {/* Display furnishing details */}
                    <CompareRow
                      label="Furnishing"
                      values={selected.map((e) => e.furnishing || '—')}
                    />

                    {/* Display parking details */}
                    <CompareRow
                      label="Parking"
                      values={selected.map((e) => e.parking || '—')}
                    />

                    {/* Display the estimated property price in bold */}
                    <CompareRow
                      label="Estimate"
                      bold
                      values={selected.map((e) => priceL(e.estimatedPrice))}
                    />

                    {/* Display the estimated price per square foot */}
                    <CompareRow
                      label="Per sq ft"
                      values={selected.map((e) => perSqft(e))}
                    />
                  </tbody>
                </table>
              )}
            </div>

            {/* Section containing all previously saved predictions */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-serif text-xl font-bold text-gray-900">
                  Prediction history
                </h2>

                {/* Show the number of currently selected estimates */}
                <span className="text-xs text-gray-400">
                  Selected {selected.length} of 3 max
                </span>
              </div>

              <div className="space-y-3">
                {/* Display each saved estimate as a selectable item */}
                {history.map((item) => {
                  const isSelected = selectedIds.includes(item._id);

                  return (
                    <div
                      key={item._id}
                      onClick={() => toggleSelect(item._id)}
                      className={`bg-white rounded-xl border px-5 py-4 flex items-center justify-between gap-4 cursor-pointer transition ${
                        isSelected
                          ? 'ring-2 ring-brand-green border-brand-green'
                          : ''
                      }`}
                    >
                      {/* Checkbox showing whether this estimate is selected */}
                      <input
                        type="checkbox"
                        checked={isSelected}
                        readOnly
                        className="accent-brand-green w-4 h-4 pointer-events-none"
                      />

                      {/* Display the date of the saved estimate */}
                      <div className="w-28 text-xs text-gray-400">
                        {formatDate(item.createdAt)}
                      </div>

                      {/* Display the property type and locality */}
                      <div className="flex-1 text-sm font-medium text-gray-900">
                        {item.bedrooms} BHK, {item.locality}
                      </div>

                      {/* Display the estimated price */}
                      <div className="text-sm font-bold text-brand-green">
                        {priceL(item.estimatedPrice)}
                      </div>

                      {/* Export the selected estimate as a PDF */}
                      <button
                        onClick={(e) => {
                          // Prevent the parent row from selecting or deselecting
                          e.stopPropagation();

                          // Generate and open/download the estimate PDF
                          exportEstimatePDF(item, user);
                        }}
                        className="text-xs font-medium text-orange-700 hover:underline ml-4"
                      >
                        View · PDF
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

// Reusable component for displaying one row in the comparison table
function CompareRow({ label, values, bold = false }) {
  // Calculate how many property columns are required
  const cols = Math.max(values.length, 1);

  return (
    <tr>
      {/* Display the name of the property detail */}
      <td className="py-3 text-gray-500 text-xs">{label}</td>

      {/* Display the corresponding value for each selected property */}
      {Array.from({ length: cols }).map((_, i) => (
        <td
          key={i}
          className={`py-3 text-sm ${
            bold ? 'font-bold text-gray-900' : 'text-gray-800'
          }`}
        >
          {/* Show a dash if a property value is not available */}
          {values[i] ?? '—'}
        </td>
      ))}
    </tr>
  );
}