import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { exportEstimatePDF } from '../utils/exportPdf';

export default function Compare() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const preselectId = location.state?.preselectId;

  const [history, setHistory] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get('/estimate/history')
      .then((r) => {
        const list = r.data || [];
        setHistory(list);

        if (list.length > 0) {
          // If navigated with a specific estimate to compare, preselect it + up to 2 others
          if (preselectId && list.some((e) => e._id === preselectId)) {
            const others = list
              .filter((e) => e._id !== preselectId)
              .slice(0, 2)
              .map((e) => e._id);
            setSelectedIds([preselectId, ...others]);
          } else {
            // Otherwise auto-select first up to 3 real saved estimates
            setSelectedIds(list.slice(0, 3).map((e) => e._id));
          }
        }
      })
      .catch((e) =>
        setError(e.response?.data?.message || 'Failed to load estimates')
      )
      .finally(() => setLoading(false));
  }, [preselectId]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const selected = selectedIds
    .map((id) => history.find((e) => e._id === id))
    .filter(Boolean);

  const formatDate = (d) =>
    new Date(d).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const priceL = (n) => `₹${(Number(n) / 100000).toFixed(1)} L`;
  const perSqft = (e) =>
    `₹${Math.round(
      Number(e.estimatedPrice) / (Number(e.area) || 1)
    ).toLocaleString('en-IN')}`;

  return (
    <div className="min-h-screen bg-brand-cream">
      {/* Navbar */}
      <header className="bg-white border-b px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded bg-brand-green text-white grid place-items-center font-bold">
            N
          </span>
          <span className="font-serif text-lg font-semibold text-gray-900">
            NivasValue
          </span>
        </div>

        <nav className="flex items-center gap-8 text-sm">
          <Link to="/estimate" className="text-gray-500 hover:text-gray-800">
            Estimate
          </Link>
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

      <main className="max-w-7xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-gray-500">Loading estimates...</p>
        ) : history.length === 0 ? (
          <div className="bg-white rounded-xl border p-6 text-sm text-gray-500">
            No predictions saved yet.{' '}
            <Link to="/estimate" className="text-brand-green underline">
              Create an estimate first
            </Link>
          </div>
        ) : (
          <>
            {/* Comparison Table */}
            <div className="bg-white rounded-xl border p-5 overflow-x-auto mb-8">
              {selected.length < 2 ? (
                <p className="text-sm text-gray-500 py-4">
                  Select at least <strong>2</strong> predictions from the history
                  below to compare side by side (max 3).
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs uppercase">
                      <th className="text-left py-2 w-32"></th>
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
                    <CompareRow
                      label="Locality"
                      values={selected.map((e) =>
                        [e.locality, e.city].filter(Boolean).join(', ')
                      )}
                    />
                    <CompareRow
                      label="Area"
                      values={selected.map(
                        (e) => `${Number(e.area).toLocaleString()} sq ft`
                      )}
                    />
                    <CompareRow
                      label="Bed / Bath"
                      values={selected.map(
                        (e) => `${e.bedrooms} / ${e.bathrooms}`
                      )}
                    />
                    <CompareRow
                      label="Furnishing"
                      values={selected.map((e) => e.furnishing || '—')}
                    />
                    <CompareRow
                      label="Parking"
                      values={selected.map((e) => e.parking || '—')}
                    />
                    <CompareRow
                      label="Estimate"
                      bold
                      values={selected.map((e) => priceL(e.estimatedPrice))}
                    />
                    <CompareRow
                      label="Per sq ft"
                      values={selected.map((e) => perSqft(e))}
                    />
                  </tbody>
                </table>
              )}
            </div>

            {/* Prediction history */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-serif text-xl font-bold text-gray-900">
                  Prediction history
                </h2>
                <span className="text-xs text-gray-400">
                  Selected {selected.length} of 3 max
                </span>
              </div>

              <div className="space-y-3">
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
                      <input
                        type="checkbox"
                        checked={isSelected}
                        readOnly
                        className="accent-brand-green w-4 h-4 pointer-events-none"
                      />
                      <div className="w-28 text-xs text-gray-400">
                        {formatDate(item.createdAt)}
                      </div>
                      <div className="flex-1 text-sm font-medium text-gray-900">
                        {item.bedrooms} BHK, {item.locality}
                      </div>
                      <div className="text-sm font-bold text-brand-green">
                        {priceL(item.estimatedPrice)}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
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

function CompareRow({ label, values, bold = false }) {
  const cols = Math.max(values.length, 1);
  return (
    <tr>
      <td className="py-3 text-gray-500 text-xs">{label}</td>
      {Array.from({ length: cols }).map((_, i) => (
        <td
          key={i}
          className={`py-3 text-sm ${
            bold ? 'font-bold text-gray-900' : 'text-gray-800'
          }`}
        >
          {values[i] ?? '—'}
        </td>
      ))}
    </tr>
  );
}