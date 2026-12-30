import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const PROPERTY_TYPES = ['Apartment', 'Independent House', 'Villa', 'Plot'];
const FURNISHING_OPTIONS = ['Unfurnished', 'Semi-furnished', 'Fully furnished'];
const PARKING_OPTIONS = ['None', 'Bike', 'Car', 'Car + Bike'];
const AMENITY_OPTIONS = ['Balcony', 'Garden', 'Lift', 'Security', 'Power backup', 'Club house'];
const MODELS = [
  { id: 'Gradient', label: 'Gradient' },
  { id: 'Random Forest', label: 'Random Forest' },
  { id: 'Decision Tree', label: 'Decision Tree' },
  { id: 'Linear', label: 'Linear' },
];

export default function Estimate() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    city: '',
    locality: '',
    pinCode: '',
    area: '',
    bedrooms: '',
    bathrooms: '',
    floors: '',
    propertyType: '',
    age: '',
    furnishing: '',
    parking: '',
    amenities: [],
    model: 'Gradient',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const toggleAmenity = (item) => {
    setForm((f) => ({
      ...f,
      amenities: f.amenities.includes(item)
        ? f.amenities.filter((a) => a !== item)
        : [...f.amenities, item],
    }));
  };

  const handleEstimate = async () => {
    setError('');

    if (
      !form.city.trim() ||
      !form.locality.trim() ||
      !form.area ||
      !form.bedrooms ||
      !form.bathrooms ||
      !form.propertyType ||
      !form.furnishing ||
      !form.parking
    ) {
      return setError('Please fill in all required property details before estimating.');
    }

    setLoading(true);
    try {
      const payload = {
        ...form,
        city: form.city.trim(),
        locality: form.locality.trim(),
        area: Number(form.area),
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        floors: Number(form.floors || 1),
        age: Number(form.age || 0),
      };
      const { data } = await api.post('/estimate', payload);
      navigate('/result', { state: { estimate: data } });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not calculate estimate');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-brand-cream">
      {/* Navbar */}
      <header className="bg-white border-b px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded bg-brand-green text-white grid place-items-center font-bold">
            N
          </span>
          <span className="font-serif text-lg font-semibold text-gray-900">NivasValue</span>
        </div>

        <nav className="flex items-center gap-8 text-sm">
          <button className="text-orange-700 font-medium border-b-2 border-orange-700 pb-0.5">
            Estimate
          </button>
          <Link to="/compare" className="text-gray-500 hover:text-gray-800">Compare</Link>
          <Link to="/history" className="text-gray-500 hover:text-gray-800">History</Link>
          <Link to="/profile" className="text-gray-500 hover:text-gray-800">Profile</Link>
        </nav>

        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-700">
            User · {user?.name?.toLowerCase() || 'user'}
          </span>
          <button onClick={handleLogout} className="text-gray-500 hover:text-red-600">
            Log out
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-serif font-bold text-gray-900">
          Tell us about the property
        </h1>
        <p className="text-sm text-gray-500 mt-1 mb-8">
          Enter your property details below.
        </p>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* LEFT: Form Sections */}
          <div className="lg:col-span-2 space-y-6">
            {/* 1. Where is it? */}
            <section className="bg-white rounded-xl border p-6">
              <h2 className="font-serif font-semibold text-lg text-gray-900 mb-4">
                1. Where is it?
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={form.city}
                    placeholder="Enter city"
                    onChange={(e) => update('city', e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    Locality
                  </label>
                  <input
                    type="text"
                    value={form.locality}
                    placeholder="Enter locality"
                    onChange={(e) => update('locality', e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    Pin code
                  </label>
                  <input
                    type="text"
                    value={form.pinCode}
                    placeholder="Enter PIN code"
                    onChange={(e) => update('pinCode', e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-3">
                You can pick a locality or just type the PIN code.
              </p>
            </section>

            {/* 2. Size and layout */}
            <section className="bg-white rounded-xl border p-6">
              <h2 className="font-serif font-semibold text-lg text-gray-900 mb-4">
                2. Size and layout
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    Area (sq ft)
                  </label>
                  <input
                    type="number"
                    value={form.area}
                    placeholder="e.g. 1200"
                    onChange={(e) => update('area', e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    Bedrooms
                  </label>
                  <Counter
                    value={form.bedrooms}
                    onChange={(v) => update('bedrooms', v)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    Bathrooms
                  </label>
                  <Counter
                    value={form.bathrooms}
                    onChange={(v) => update('bathrooms', v)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    Floors
                  </label>
                  <input
                    type="number"
                    value={form.floors}
                    placeholder="e.g. 1"
                    onChange={(e) => update('floors', e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    Property type
                  </label>
                  <select
                    value={form.propertyType}
                    onChange={(e) => update('propertyType', e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5 bg-white"
                  >
                    <option value="">Select type</option>
                    {PROPERTY_TYPES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    Age of building (years)
                  </label>
                  <input
                    type="number"
                    value={form.age}
                    placeholder="e.g. 4"
                    onChange={(e) => update('age', e.target.value)}
                    className="w-full border rounded-lg px-3 py-2.5"
                  />
                </div>
              </div>
            </section>

            {/* 3. Features */}
            <section className="bg-white rounded-xl border p-6">
              <h2 className="font-serif font-semibold text-lg text-gray-900 mb-4">
                3. Features
              </h2>

              <div className="mb-5">
                <label className="block text-xs font-medium text-gray-500 uppercase mb-2">
                  Furnishing
                </label>
                <div className="flex flex-wrap gap-2">
                  {FURNISHING_OPTIONS.map((opt) => (
                    <Pill
                      key={opt}
                      active={form.furnishing === opt}
                      onClick={() => update('furnishing', opt)}
                    >
                      {opt}
                    </Pill>
                  ))}
                </div>
              </div>

              <div className="mb-5">
                <label className="block text-xs font-medium text-gray-500 uppercase mb-2">
                  Parking
                </label>
                <div className="flex flex-wrap gap-2">
                  {PARKING_OPTIONS.map((opt) => (
                    <Pill
                      key={opt}
                      active={form.parking === opt}
                      onClick={() => update('parking', opt)}
                    >
                      {opt}
                    </Pill>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 uppercase mb-2">
                  Amenities
                </label>
                <div className="flex flex-wrap gap-2">
                  {AMENITY_OPTIONS.map((opt) => (
                    <Pill
                      key={opt}
                      active={form.amenities.includes(opt)}
                      onClick={() => toggleAmenity(opt)}
                    >
                      {opt}
                    </Pill>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT: Summary + Models + Button */}
          <aside className="space-y-4 lg:sticky lg:top-6">
            <div className="bg-white rounded-xl border p-6">
              <h2 className="font-serif text-lg font-semibold text-gray-900">
                Your home so far
              </h2>
              <p className="text-xs text-gray-400 mt-1 mb-4">Check before you estimate</p>

              <dl className="text-sm divide-y">
                <SummaryRow label="Locality" value={form.locality || '—'} />
                <SummaryRow label="Type" value={form.propertyType || '—'} />
                <SummaryRow
                  label="Area"
                  value={form.area ? `${Number(form.area).toLocaleString()} sq ft` : '—'}
                />
                <SummaryRow
                  label="Rooms"
                  value={
                    form.bedrooms || form.bathrooms
                      ? `${form.bedrooms || 0} bed · ${form.bathrooms || 0} bath`
                      : '—'
                  }
                />
                <SummaryRow label="Furnishing" value={form.furnishing || '—'} />
                <SummaryRow label="Parking" value={form.parking || '—'} />
              </dl>

              <div className="mt-5">
                <p className="text-xs font-medium text-gray-500 uppercase mb-2">Model</p>
                <div className="flex flex-wrap gap-2">
                  {MODELS.map((m) => (
                    <Pill
                      key={m.id}
                      active={form.model === m.id}
                      onClick={() => update('model', m.id)}
                    >
                      {m.label}
                    </Pill>
                  ))}
                </div>
                <p className="text-xs text-gray-400 mt-3">
                  Most accurate right now: Gradient Boosting
                </p>
              </div>
            </div>

            <button
              onClick={handleEstimate}
              disabled={loading}
              className="w-full py-3.5 rounded-lg bg-orange-700 hover:bg-orange-800 text-white font-medium transition disabled:opacity-60"
            >
              {loading ? 'Calculating...' : 'Estimate price →'}
            </button>
          </aside>
        </div>
      </main>
    </div>
  );
}

function Counter({ value, onChange }) {
  return (
    <div className="flex items-center justify-between border rounded-lg px-2 py-1.5">
      <button
        type="button"
        onClick={() => onChange(Math.max(0, (Number(value) || 0) - 1))}
        className="w-7 h-7 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold"
      >
        −
      </button>
      <span className="text-sm font-medium">{value === '' ? '0' : value}</span>
      <button
        type="button"
        onClick={() => onChange((Number(value) || 0) + 1)}
        className="w-7 h-7 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold"
      >
        +
      </button>
    </div>
  );
}

function Pill({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-1.5 rounded-full text-sm border transition ${
        active
          ? 'bg-brand-green text-white border-brand-green'
          : 'bg-white text-gray-700 border-gray-300 hover:border-brand-green'
      }`}
    >
      {children}
    </button>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex justify-between py-2.5">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium text-gray-900 text-right">{value}</dd>
    </div>
  );
}