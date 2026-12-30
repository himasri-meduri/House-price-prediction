import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const API_ORIGIN = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '')
  : 'http://localhost:5000';

const CITIES = ['Vijayawada', 'Hyderabad', 'Visakhapatnam', 'Guntur', 'Warangal'];
const INTERESTS = [
  'Apartment / Independent House',
  'Villa',
  'Plot',
  'Commercial',
];

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [uploading, setUploading] = useState(false);
  const [stats, setStats] = useState({
    totalEstimates: 0,
    savedEstimates: 0,
    favorites: 0,
  });
  const [expandedBio, setExpandedBio] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  const nameParts = (user?.name || '').trim().split(' ');
  const [form, setForm] = useState({
    username: (user?.email || '').split('@')[0] || 'user',
    email: user?.email || '',
    firstName: nameParts[0] || '',
    lastName: nameParts.slice(1).join(' ') || '',
    addressLine: user?.addressLine || user?.address || '',
    city: user?.city || user?.preferredCity || 'Vijayawada',
    state: user?.state || 'Andhra Pradesh, India',
    pinCode: user?.pinCode || '',
    preferredCity: user?.preferredCity || 'Vijayawada',
    propertyInterest:
      user?.propertyInterest || 'Apartment / Independent House',
    mobile: user?.phone || '',
    bio:
      user?.bio ||
      'Looking to estimate and track property valuations in Vijayawada, with a focus on Benz Circle and Patamata apartments.',
  });

  useEffect(() => {
    if (!user) return;
    setAvatar(user.avatar || '');
    const parts = (user.name || '').trim().split(' ');
    setForm((f) => ({
      ...f,
      username: (user.email || '').split('@')[0] || 'user',
      email: user.email || '',
      firstName: parts[0] || '',
      lastName: parts.slice(1).join(' ') || '',
      addressLine: user.addressLine || user.address || '',
      city: user.city || user.preferredCity || 'Vijayawada',
      state: user.state || 'Andhra Pradesh, India',
      pinCode: user.pinCode || '',
      preferredCity: user.preferredCity || 'Vijayawada',
      propertyInterest:
        user.propertyInterest || 'Apartment / Independent House',
      mobile: user.phone || '',
      bio:
        user.bio ||
        'Looking to estimate and track property valuations in Vijayawada, with a focus on Benz Circle and Patamata apartments.',
    }));
  }, [user]);

  useEffect(() => {
    api
      .get('/estimate/history')
      .then((r) => {
        const list = r.data || [];
        const savedCount = list.filter((e) => e.saved).length;
        setStats({
          totalEstimates: list.length,
          savedEstimates: savedCount,
          favorites: savedCount,
        });
      })
      .catch(() => {});
  }, []);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const fullName =
    `${form.firstName} ${form.lastName}`.trim() || user?.name || 'User';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setUploading(true);

    try {
      const fd = new FormData();
      fd.append('avatar', file);

      const { data } = await api.post('/auth/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setAvatar(data.avatar);
      if (setUser) setUser((prev) => ({ ...prev, avatar: data.avatar }));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not upload photo');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    setSaving(true);

    try {
      const { data } = await api.put('/auth/profile', {
        name: fullName,
        phone: form.mobile,
        preferredCity: form.preferredCity,
        address: form.addressLine,
        addressLine: form.addressLine,
        city: form.city,
        state: form.state,
        pinCode: form.pinCode,
        propertyInterest: form.propertyInterest,
        bio: form.bio,
      });

      if (setUser) setUser((prev) => ({ ...prev, ...data }));
      setSavedMsg('Changes saved');
      setTimeout(() => setSavedMsg(''), 2500);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const avatarSrc = avatar
    ? avatar.startsWith('http')
      ? avatar
      : `${API_ORIGIN}${avatar}`
    : '';

  return (
    <div className="min-h-screen bg-brand-cream">
      {/* Standard Navbar — unchanged */}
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
          <Link to="/compare" className="text-gray-500 hover:text-gray-800">
            Compare
          </Link>
          <Link to="/history" className="text-gray-500 hover:text-gray-800">
            History
          </Link>
          <button className="text-orange-700 font-medium border-b-2 border-orange-700 pb-0.5">
            Profile
          </button>
        </nav>

        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-700">
            User · {user?.name?.toLowerCase() || 'user'}
          </span>
          <button
            onClick={handleLogout}
            className="text-gray-500 hover:text-red-600"
          >
            Log out
          </button>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="relative h-56 overflow-hidden">
        <img
          src="/house4.webp"
          alt="Modern house"
          className="w-full h-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1b5e52]/95 via-[#1b5e52]/80 to-transparent" />

        <div className="relative max-w-6xl mx-auto px-6 h-full flex flex-col justify-center text-white">
          <h1 className="text-3xl font-bold">
            Hello {form.firstName || 'there'}
          </h1>
          <p className="text-sm text-white/85 mt-2 max-w-md">
            This is your profile page. Manage your personal details, saved
            properties, and estimated values.
          </p>
          <div className="flex gap-3 mt-4">
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('profile-form')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }
              className="px-4 py-2 rounded-md bg-[#2fa58c] hover:bg-[#268d77] text-white text-xs font-medium transition"
            >
              Edit profile
            </button>
            <button
              type="button"
              className="px-4 py-2 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition"
            >
              Settings
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 -mt-10 pb-12 relative z-10">
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: My account */}
          <form
            id="profile-form"
            onSubmit={handleSave}
            className="lg:col-span-8 bg-white rounded-xl shadow-sm border p-6"
          >
            <div className="flex items-center justify-between border-b pb-3 mb-5">
              <h2 className="font-serif text-lg font-bold text-gray-900">
                My account
              </h2>
              <button
                type="button"
                className="px-3 py-1 rounded border text-xs text-gray-600 hover:bg-gray-50"
              >
                Settings
              </button>
            </div>

            <p className="text-[11px] font-semibold tracking-wider text-gray-400 uppercase mb-3">
              User information
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <Field
                label="Username"
                value={form.username}
                onChange={(v) => update('username', v)}
              />
              <Field label="Email address" value={form.email} disabled />
              <Field
                label="First name"
                value={form.firstName}
                onChange={(v) => update('firstName', v)}
              />
              <Field
                label="Last name"
                value={form.lastName}
                onChange={(v) => update('lastName', v)}
              />
            </div>

            <p className="text-[11px] font-semibold tracking-wider text-gray-400 uppercase mb-3">
              Contact & location
            </p>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="md:col-span-1">
                <Field
                  label="Address"
                  value={form.addressLine}
                  onChange={(v) => update('addressLine', v)}
                />
              </div>
              <Field
                label="City"
                value={form.city}
                onChange={(v) => update('city', v)}
              />
              <Field
                label="State/Country"
                value={form.state}
                onChange={(v) => update('state', v)}
              />
              <Field
                label="PIN Code"
                value={form.pinCode}
                onChange={(v) => update('pinCode', v)}
              />
            </div>

            <p className="text-[11px] font-semibold tracking-wider text-gray-400 uppercase mb-3">
              Preferences
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Preferred City
                </label>
                <select
                  value={form.preferredCity}
                  onChange={(e) => update('preferredCity', e.target.value)}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-white"
                >
                  {CITIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Property Interest
                </label>
                <select
                  value={form.propertyInterest}
                  onChange={(e) => update('propertyInterest', e.target.value)}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-white"
                >
                  {INTERESTS.map((i) => (
                    <option key={i}>{i}</option>
                  ))}
                </select>
              </div>

              <Field
                label="Mobile"
                value={form.mobile}
                placeholder="+91 98765 43210"
                onChange={(v) => update('mobile', v)}
              />
            </div>

            <div className="flex items-center gap-3 pt-2 border-t">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-md bg-[#1b8a6b] hover:bg-[#166e56] text-white text-sm font-medium transition disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
              {savedMsg && (
                <span className="text-xs text-brand-green font-medium">
                  {savedMsg}
                </span>
              )}
            </div>
          </form>

          {/* RIGHT: Summary card with photo upload */}
          <aside className="lg:col-span-4 bg-white rounded-xl shadow-sm border p-6 relative mt-6 lg:mt-10">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />

            {/* Overlapping avatar with Change photo */}
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex flex-col items-center">
              <button
                type="button"
                onClick={handlePhotoClick}
                disabled={uploading}
                className="w-20 h-20 rounded-full border-4 border-white bg-gradient-to-br from-gray-200 to-gray-300 shadow flex items-center justify-center relative overflow-hidden hover:opacity-90 transition"
                title="Change photo"
              >
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-2xl font-bold text-gray-700">
                    {initials}
                  </span>
                )}

                <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-orange-100 text-orange-800 text-[9px] font-bold grid place-items-center border border-white">
                  {uploading ? '…' : initials}
                </span>
              </button>
            </div>

            <div className="flex justify-center mt-11 mb-2">
              <button
                type="button"
                onClick={handlePhotoClick}
                disabled={uploading}
                className="text-xs text-brand-green hover:underline font-medium"
              >
                {uploading ? 'Uploading...' : 'Change photo'}
              </button>
            </div>

            <div className="flex justify-between text-xs mb-5 mt-2">
              <button className="px-3 py-1 rounded border text-gray-700 hover:bg-gray-50">
                Connect
              </button>
              <button className="px-3 py-1 rounded border text-gray-700 hover:bg-gray-50">
                Message
              </button>
            </div>

            <div className="grid grid-cols-3 text-center border-b pb-4 mb-4">
              <div>
                <p className="text-lg font-bold text-gray-900">
                  {stats.savedEstimates}
                </p>
                <p className="text-[11px] text-gray-400">Saved Estimates</p>
              </div>
              <div className="border-x">
                <p className="text-lg font-bold text-gray-900">
                  {stats.totalEstimates}
                </p>
                <p className="text-[11px] text-gray-400">Estimations</p>
              </div>
              <div>
                <p className="text-lg font-bold text-gray-900">
                  {stats.favorites}
                </p>
                <p className="text-[11px] text-gray-400">Favorites</p>
              </div>
            </div>

            <h3 className="font-serif text-center font-bold text-gray-900 text-base">
              {fullName}
            </h3>
            <p className="text-center text-xs text-gray-500 mt-0.5">
              {form.city}, {form.state}
            </p>
            <p className="text-center text-[11px] text-gray-600 font-medium mt-2">
              Registered Homeowner / Buyer · NivasValue Member
            </p>

            <div className="border-t mt-4 pt-4 text-center text-xs text-gray-500 leading-relaxed">
              {expandedBio
                ? form.bio
                : form.bio.slice(0, 110) + (form.bio.length > 110 ? '...' : '')}
              <button
                type="button"
                onClick={() => setExpandedBio((v) => !v)}
                className="block mx-auto mt-1 text-brand-green text-xs font-medium hover:underline"
              >
                {expandedBio ? 'Show less' : 'Show more'}
              </button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function Field({ label, value, onChange, disabled = false, placeholder = '' }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">
        {label}
      </label>
      <input
        type="text"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange && onChange(e.target.value)}
        className={`w-full border rounded-md px-3 py-2 text-sm ${
          disabled ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : 'bg-white'
        }`}
      />
    </div>
  );
}