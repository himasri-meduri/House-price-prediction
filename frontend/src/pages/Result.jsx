import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { exportEstimatePDF } from '../utils/exportPdf';

export default function Result() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const params = useParams();
  const navigate = useNavigate();

  const [estimate, setEstimate] = useState(location.state?.estimate || null);
  const [loading, setLoading] = useState(!location.state?.estimate && !!params.id);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(location.state?.estimate?.saved || false);

  const [rating, setRating] = useState('');
  const [feedback, setFeedback] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (estimate || !params.id) return;
    setLoading(true);
    api
      .get(`/estimate/${params.id}`)
      .then((r) => {
        setEstimate(r.data);
        setSaved(!!r.data.saved);
      })
      .catch((e) => {
        setError(e.response?.data?.message || 'Estimate not found');
      })
      .finally(() => setLoading(false));
  }, [params.id, estimate]);

  useEffect(() => {
    if (!estimate && !params.id) navigate('/estimate', { replace: true });
  }, [estimate, params.id, navigate]);

  if (loading) return <div className="p-10 text-sm text-gray-500">Loading estimate...</div>;
  if (error) {
    return (
      <div className="p-10">
        <p className="text-red-600 mb-3">{error}</p>
        <Link to="/estimate" className="text-brand-green underline">Back to Estimate</Link>
      </div>
    );
  }
  if (!estimate) return null;

  const price = Number(estimate.estimatedPrice || 0);
  const area = Number(estimate.area) || 1;
  const priceLakh = (price / 100000).toFixed(1);
  const lowLakh = ((price * 0.925) / 100000).toFixed(1);
  const highLakh = ((price * 1.075) / 100000).toFixed(1);
  const perSqft = Math.round(price / area);
  const modelLabel =
    estimate.model === 'Gradient'
      ? 'Gradient Boosting'
      : estimate.model || 'Gradient Boosting';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSave = async () => {
    if (!estimate._id) return;
    try {
      const { data } = await api.patch(`/estimate/${estimate._id}/save`);
      setSaved(!!data.saved);
      setEstimate((prev) => ({ ...prev, saved: !!data.saved }));
    } catch (e) {
      setError(e.response?.data?.message || 'Could not save estimate');
    }
  };

  const handleFeedback = async (e) => {
    e.preventDefault();
    if (!rating && !feedback.trim()) {
      setError('Choose a rating or write a short comment first');
      return;
    }
    setError('');
    setSending(true);
    try {
      await api.post('/feedback', {
        estimateId: estimate._id,
        rating,
        comment: feedback,
      });
      setSent(true);
      setFeedback('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send feedback');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-cream">
      {/* Navbar */}
      <header className="bg-white border-b px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded bg-brand-green text-white grid place-items-center font-bold">N</span>
          <span className="font-serif text-lg font-semibold text-gray-900">NivasValue</span>
        </div>

        <nav className="flex items-center gap-8 text-sm">
          <Link to="/estimate" className="text-gray-500 hover:text-gray-800">Estimate</Link>
          <Link to="/compare" className="text-gray-500 hover:text-gray-800">Compare</Link>
          <Link to="/history" className="text-gray-500 hover:text-gray-800">History</Link>
          <Link to="/profile" className="text-gray-500 hover:text-gray-800">Profile</Link>
        </nav>

        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-700">User · {user?.name?.toLowerCase() || 'user'}</span>
          <button onClick={handleLogout} className="text-gray-500 hover:text-red-600">Log out</button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* LEFT */}
          <div className="lg:col-span-2 space-y-6">
            {/* Dark green price card */}
            <div className="bg-brand-green text-white rounded-2xl p-7 flex flex-col md:flex-row justify-between gap-6">
              <div>
                <p className="text-sm text-green-100">
                  Estimate for · {estimate.bedrooms} BHK, {estimate.locality}
                </p>
                <h1 className="text-4xl md:text-5xl font-serif font-bold mt-2">
                  ₹{priceLakh} lakh
                </h1>
                <p className="text-xs text-green-100 mt-3">
                  Likely range ₹{lowLakh}–₹{highLakh} L · ₹{perSqft.toLocaleString('en-IN')} per sq ft · {modelLabel}
                </p>
              </div>

              <div className="flex flex-col gap-2.5 w-full md:w-52">
                <button
                  onClick={() => exportEstimatePDF(estimate, user)}
                  className="w-full py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium transition"
                >
                  Export PDF
                </button>
                <button
                  onClick={handleSave}
                  className="w-full py-2.5 rounded-lg bg-white text-gray-800 hover:bg-gray-100 text-sm font-medium transition"
                >
                  {saved ? 'Saved ★' : 'Save estimate'}
                </button>
                <Link
                  to="/compare"
                  state={{ preselectId: estimate._id }}
                  className="w-full py-2.5 rounded-lg bg-white text-gray-800 hover:bg-gray-100 text-sm font-medium transition text-center"
                >
                  Add to compare
                </Link>
              </div>
            </div>

            {/* Real entered details */}
            <div className="bg-white rounded-2xl border p-7">
              <h2 className="font-serif text-xl font-bold text-gray-900 mb-4">
                Property details
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <Detail label="City" value={estimate.city} />
                <Detail label="Locality" value={estimate.locality} />
                <Detail label="PIN Code" value={estimate.pinCode || '—'} />
                <Detail label="Type" value={estimate.propertyType} />
                <Detail label="Area" value={`${area.toLocaleString()} sq ft`} />
                <Detail label="Rooms" value={`${estimate.bedrooms} bed · ${estimate.bathrooms} bath`} />
                <Detail label="Floors" value={estimate.floors || 1} />
                <Detail label="Age" value={`${estimate.age || 0} years`} />
                <Detail label="Furnishing" value={estimate.furnishing} />
                <Detail label="Parking" value={estimate.parking} />
                <Detail
                  label="Amenities"
                  value={estimate.amenities?.length ? estimate.amenities.join(', ') : 'None'}
                />
                <Detail label="Model" value={modelLabel} />
              </div>
            </div>
          </div>

          {/* RIGHT */}
          <aside className="space-y-6">
            <div className="bg-white rounded-2xl border p-6">
              <h2 className="font-serif text-lg font-bold text-gray-900 mb-3">
                Does this feel right?
              </h2>
              <div className="flex flex-wrap gap-2 mb-4">
                {['Too low', 'About right', 'Too high'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setRating(opt)}
                    className={`px-3.5 py-1.5 rounded-full text-xs border transition ${
                      rating === opt
                        ? 'bg-brand-green text-white border-brand-green'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-brand-green'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                Tell us more (optional)
              </label>
              <textarea
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                className="w-full border rounded-lg p-3 text-sm mb-3 focus:outline-none focus:ring-1 focus:ring-brand-green"
              />

              <button
                type="button"
                onClick={handleFeedback}
                disabled={sending}
                className="w-full py-2.5 rounded-lg bg-orange-300 hover:bg-orange-400 text-white text-sm font-medium transition disabled:opacity-60"
              >
                {sending ? 'Sending...' : sent ? 'Feedback sent — thank you!' : 'Send feedback'}
              </button>
            </div>

            <Link
              to="/history"
              className="block text-center text-xs text-brand-green hover:underline"
            >
              View all in History →
            </Link>
          </aside>
        </div>
      </main>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <p className="text-[11px] text-gray-400 uppercase">{label}</p>
      <p className="font-medium text-gray-900 mt-0.5">{value}</p>
    </div>
  );
}