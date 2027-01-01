import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

// Available property types
const PROPERTY_TYPES = ['Apartment', 'Independent House', 'Villa', 'Plot'];

// Available furnishing options
const FURNISHING_OPTIONS = ['Unfurnished', 'Semi-furnished', 'Fully furnished'];

// Available parking options
const PARKING_OPTIONS = ['None', 'Bike', 'Car', 'Car + Bike'];

// Available amenities that users can select
const AMENITY_OPTIONS = ['Balcony', 'Garden', 'Lift', 'Security', 'Power backup', 'Club house'];

// Available prediction models (XGBoost added)
const MODELS = [
  { id: 'XGBoost', label: 'XGBoost' },
  { id: 'Gradient', label: 'Gradient' },
  { id: 'Random Forest', label: 'Random Forest' },
  { id: 'Decision Tree', label: 'Decision Tree' },
  { id: 'Linear', label: 'Linear' },
];

// Indian PIN prefix mapping (3-digit primary, 2-digit fallback)
const PIN_CITY_MAP = [
  { prefix: '520', city: 'Vijayawada' },
  { prefix: '521', city: 'Vijayawada' },
  { prefix: '522', city: 'Guntur' },
  { prefix: '500', city: 'Hyderabad' },
  { prefix: '501', city: 'Hyderabad' },
  { prefix: '530', city: 'Visakhapatnam' },
];

const validatePinCode = (pin) => {
  if (!/^\d{6}$/.test(pin)) return 'PIN code must be exactly 6 digits';
  if (pin[0] === '0') return 'PIN code cannot start with 0';
  return '';
};

const suggestCityFromPin = (pin) => {
  if (!/^\d{6}$/.test(pin)) return '';
  const p3 = pin.slice(0, 3);
  const p2 = pin.slice(0, 2);

  const exact = PIN_CITY_MAP.find((m) => m.prefix === p3);
  if (exact) return exact.city;

  // Fallback broad prefix
  if (p2 === '52') return 'Vijayawada';
  if (p2 === '50') return 'Hyderabad';
  if (p2 === '53') return 'Visakhapatnam';
  return '';
};

export default function Estimate() {
  // Get the logged-in user's details and logout function
  const { user, logout } = useAuth();

  // Used to navigate between pages
  const navigate = useNavigate();

  // Store all the property details entered by the user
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
    balconies: '',
    garden: 'No',
    furnishing: '',
    parking: '',
    amenities: [],
    model: 'XGBoost',
  });

  const [pinError, setPinError] = useState('');

  // Track whether the price calculation is in progress
  const [loading, setLoading] = useState(false);

  // Store error messages
  const [error, setError] = useState('');

  // Update a particular field in the property form
  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  // Add or remove an amenity from the selected amenities list
  const toggleAmenity = (item) => {
    setForm((f) => ({
      ...f,
      amenities: f.amenities.includes(item)
        ? f.amenities.filter((a) => a !== item) // Remove if already selected
        : [...f.amenities, item], // Add if not selected
    }));
  };

  // Handle PIN code change with validation & city suggestion
  const handlePinChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
    update('pinCode', val);

    if (val.length === 6) {
      const err = validatePinCode(val);
      setPinError(err);
      if (!err) {
        const suggested = suggestCityFromPin(val);
        if (suggested && !form.city.trim()) {
          update('city', suggested);
        }
      }
    } else {
      setPinError(val.length > 0 ? 'PIN code must be exactly 6 digits' : '');
    }
  };

  // Validate the form and request a property price estimate
  const handleEstimate = async () => {
    // Clear the previous error message
    setError('');

    // Validate PIN code if entered (or require it)
    if (!form.pinCode.trim()) {
      return setError('Please enter a 6-digit PIN code.');
    }
    const pinErr = validatePinCode(form.pinCode.trim());
    if (pinErr) {
      return setError(pinErr);
    }

    // Check whether all required property details are entered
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

    // Show the loading state while calculating the estimate
    setLoading(true);

    try {
      // Prepare the property details before sending them to the backend
      const payload = {
        ...form,
        city: form.city.trim(),
        locality: form.locality.trim(),
        pinCode: form.pinCode.trim(),
        area: Number(form.area),
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        floors: Number(form.floors || 1),
        age: Number(form.age || 0),
        balconies: Number(form.balconies || 0),
        garden: form.garden || 'No',
        hasGarden: form.garden === 'Yes',
      };

      // Send the property details to the backend API
      const { data } = await api.post('/estimate', payload);

      // Navigate to the result page and pass the calculated estimate
      navigate('/result', { state: { estimate: data } });
    } catch (err) {
      // Display the backend error or a default error message
      setError(err.response?.data?.message || 'Could not calculate estimate');
    } finally {
      // Stop the loading state after the request is completed
      setLoading(false);
    }
  };

  // Log out the user and redirect to the login page
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const suggestedCity =
    form.pinCode.length === 6 && !pinError ? suggestCityFromPin(form.pinCode) : '';

  return (
    <div className="min-h-screen bg-[#f8faf9]">
      {/* Responsive Navigation bar */}
      <header className="bg-white border-b px-4 md:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {/* Website logo */}
          <span className="w-8 h-8 rounded bg-brand-green text-white grid place-items-center font-bold">
            N
          </span>

          {/* Website name */}
          <span className="font-serif text-lg font-semibold text-gray-900">NivasValue</span>
        </div>

        {/* Navigation links */}
        <nav className="flex items-center gap-4 md:gap-8 text-xs md:text-sm overflow-x-auto">
          {/* Highlight the current Estimate page */}
          <button className="text-orange-700 font-medium border-b-2 border-orange-700 pb-0.5 whitespace-nowrap">
            Estimate
          </button>

          <Link to="/compare" className="text-gray-500 hover:text-gray-800 whitespace-nowrap">
            Compare
          </Link>
          <Link to="/history" className="text-gray-500 hover:text-gray-800 whitespace-nowrap">
            History
          </Link>
          <Link to="/profile" className="text-gray-500 hover:text-gray-800 whitespace-nowrap">
            Profile
          </Link>
        </nav>

        {/* Display the logged-in user's name and logout option */}
        <div className="flex items-center gap-3 md:gap-4 text-xs md:text-sm">
          <span className="text-gray-700 truncate max-w-[120px] md:max-w-none">
            User · {user?.name?.toLowerCase() || 'user'}
          </span>

          <button onClick={handleLogout} className="text-gray-500 hover:text-red-600 whitespace-nowrap">
            Log out
          </button>
        </div>
      </header>

      {/* Main content area */}
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-10">
        {/* Page heading and description */}
        <h1 className="text-2xl md:text-3xl font-serif font-bold text-gray-900">
          Tell us about the property
        </h1>

        <p className="text-sm text-gray-500 mt-1 mb-6 md:mb-8">
          Enter your property details below.
        </p>

        {/* Display an error message if form validation or API request fails */}
        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        {/* Divide the page into property form and summary sections */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

          {/* LEFT SIDE: Property details form */}
          <div className="lg:col-span-2 space-y-6">

            {/* Section 1: Property location details */}
            <section className="bg-white rounded-xl border p-4 md:p-6">
              <h2 className="font-serif font-semibold text-lg text-gray-900 mb-4">
                1. Where is it?
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                {/* City input field */}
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

                {/* Locality input field */}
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

                {/* PIN code input field */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    Pin code
                  </label>

                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.pinCode}
                    placeholder="e.g. 520010"
                    onChange={handlePinChange}
                    className={`w-full border rounded-lg px-3 py-2.5 ${
                      pinError ? 'border-red-400' : ''
                    }`}
                  />
                  {pinError && (
                    <p className="text-xs text-red-500 mt-1">{pinError}</p>
                  )}
                </div>
              </div>

              {/* Additional information about entering the location */}
              <p className="text-xs text-gray-400 mt-3">
                Enter a valid 6-digit Indian PIN code; we can suggest the city automatically.
              </p>

              {suggestedCity && (
                <p className="text-xs text-brand-green mt-1">
                  Suggested city from PIN: <strong>{suggestedCity}</strong>
                </p>
              )}
            </section>

            {/* Section 2: Property size and layout details */}
            <section className="bg-white rounded-xl border p-4 md:p-6">
              <h2 className="font-serif font-semibold text-lg text-gray-900 mb-4">
                2. Size and layout
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                {/* Property area input */}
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

                {/* Bedroom count using the reusable Counter component */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    Bedrooms
                  </label>

                  <Counter
                    value={form.bedrooms}
                    onChange={(v) => update('bedrooms', v)}
                  />
                </div>

                {/* Bathroom count using the reusable Counter component */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    Bathrooms
                  </label>

                  <Counter
                    value={form.bathrooms}
                    onChange={(v) => update('bathrooms', v)}
                  />
                </div>

                {/* Number of floors input */}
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

                {/* Property type selection */}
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

                    {/* Display all available property types */}
                    {PROPERTY_TYPES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                {/* Building age input */}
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

            {/* Section 3: Property features and amenities */}
            <section className="bg-white rounded-xl border p-4 md:p-6">
              <h2 className="font-serif font-semibold text-lg text-gray-900 mb-4">
                3. Features
              </h2>

              {/* Furnishing options */}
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

              {/* Parking options */}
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

              {/* Amenity selection */}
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

          {/* RIGHT SIDE: Property summary, model selection and estimate button */}
          <aside className="space-y-4 lg:sticky lg:top-6">

            {/* Display a summary of the entered property details */}
            <div className="bg-white rounded-xl border p-4 md:p-6">
              <h2 className="font-serif text-lg font-semibold text-gray-900">
                Your home so far
              </h2>

              <p className="text-xs text-gray-400 mt-1 mb-4">Check before you estimate</p>

              {/* Show the current form values in a summary list */}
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

                <SummaryRow
                  label="Balconies"
                  value={form.balconies ? String(form.balconies) : '0'}
                />
                <SummaryRow label="Garden" value={form.garden || 'No'} />
                <SummaryRow label="Furnishing" value={form.furnishing || '—'} />
                <SummaryRow label="Parking" value={form.parking || '—'} />
              </dl>

              {/* Prediction model selection */}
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

                {/* Display the current model information */}
                <p className="text-xs text-gray-400 mt-3">
                  Most accurate right now: XGBoost / Gradient Boosting
                </p>
              </div>
            </div>

            {/* Submit the property details and calculate the estimated price */}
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

// Reusable component for increasing or decreasing counts
function Counter({ value, onChange }) {
  return (
    <div className="flex items-center justify-between border rounded-lg px-2 py-1.5">
      {/* Decrease the count, without allowing it to go below zero */}
      <button
        type="button"
        onClick={() => onChange(Math.max(0, (Number(value) || 0) - 1))}
        className="w-7 h-7 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold"
      >
        −
      </button>

      {/* Display the current count */}
      <span className="text-sm font-medium">{value === '' ? '0' : value}</span>

      {/* Increase the count by one */}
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

// Reusable button component for selecting options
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

// Reusable component for displaying property details in the summary section
function SummaryRow({ label, value }) {
  return (
    <div className="flex justify-between py-2.5">
      {/* Display the property detail name */}
      <dt className="text-gray-500">{label}</dt>

      {/* Display the entered property value */}
      <dd className="font-medium text-gray-900 text-right">{value}</dd>
    </div>
  );
}