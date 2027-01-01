// React hooks manage profile data, component state, side effects, and the hidden file input.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

// Base server address used to display uploaded profile photos returned as relative paths.
const API_ORIGIN = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '')
  : 'http://localhost:5000';

// Options shown in the Property Interest dropdown.
const INTERESTS = [
  'Apartment / Independent House',
  'Villa',
  'Plot',
  'Commercial',
];

// Only these image formats are accepted for profile photos.
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

// Main Profile page: loads account details, lets the user edit them, and manages the profile photo.
export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // State for the profile photo and its upload/removal progress.
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  // Counts shown in the profile summary card.
  const [stats, setStats] = useState({
    totalEstimates: 0,
    savedEstimates: 0,
    favorites: 0,
  });

  // UI state for saving, status messages, errors, and expanding the bio text.
  const [expandedBio, setExpandedBio] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  // Form values start empty and are filled with the signed-in user's saved details below.
  const [form, setForm] = useState({
    username: '',
    email: user?.email || '',
    firstName: '',
    lastName: '',
    addressLine: '',
    city: '',
    state: '',
    pinCode: '',
    preferredCity: '',
    propertyInterest: '',
    mobile: '',
    bio: '',
  });

  // Copy the authenticated user's information into the editable form when it becomes available or changes.
  useEffect(() => {
    if (!user) return;
    setAvatar(user.avatar || '');

    const parts = (user.name || '').trim().split(' ');
    const first = parts[0] || '';
    const last = parts.slice(1).join(' ') || '';

    setForm({
      username: user.username || '',
      email: user.email || '',
      firstName: first,
      lastName: last,
      addressLine: user.addressLine || user.address || '',
      city: user.city || '',
      state: user.state || '',
      pinCode: user.pinCode || '',
      preferredCity: user.preferredCity || '',
      propertyInterest: user.propertyInterest || '',
      mobile: user.phone || '',
      bio: user.bio || '',
    });
  }, [user]);

  // Load the user's estimate history and calculate the summary counts for this profile.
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

  // Update one form field while keeping the other form values unchanged.
  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  // Build the display name from the first and last name fields, with a fallback to the account name.
  const fullName =
    `${form.firstName} ${form.lastName}`.trim() || user?.name || 'User';

  // Create up to two initials to display when the user has not uploaded a photo.
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // Open the hidden file picker when the user clicks the photo or upload button.
  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  // Validate the selected image, upload it to the backend, and update the displayed avatar.
  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');

    // Reject file formats that are not supported.
    if (!ALLOWED_TYPES.includes(file.type)) {
      e.target.value = '';
      return setError('Only JPG, PNG, or WebP images are allowed.');
    }

    // Reject images larger than the 5 MB upload limit.
    if (file.size > MAX_SIZE) {
      e.target.value = '';
      return setError('Photo size must be 5 MB or less.');
    }

    setUploading(true);

    try {
      // FormData is used because the request contains an image file.
      const fd = new FormData();
      fd.append('avatar', file);

      // Send the image to the avatar endpoint and use the returned image path.
      const { data } = await api.post('/auth/avatar', fd);

      setAvatar(data.avatar);
      if (setUser) setUser((prev) => ({ ...prev, avatar: data.avatar }));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not upload photo');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  // Delete the current profile photo from the backend and clear it from the UI.
  const handleRemovePhoto = async () => {
    if (!avatar) return;
    setError('');
    setRemoving(true);

    try {
      await api.delete('/auth/avatar');
      setAvatar('');
      if (setUser) setUser((prev) => ({ ...prev, avatar: '' }));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not remove photo');
    } finally {
      setRemoving(false);
    }
  };

  // Save the edited profile information through the authenticated profile API.
  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    setSaving(true);

    try {
      // Send the updated profile fields to the backend.
      const { data } = await api.put('/auth/profile', {
        name: fullName,
        username: form.username.trim(),
        phone: form.mobile.trim(),
        preferredCity: form.preferredCity.trim(),
        address: form.addressLine.trim(),
        addressLine: form.addressLine.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pinCode: form.pinCode.trim(),
        propertyInterest: form.propertyInterest,
        bio: form.bio.trim(),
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

  // Log out the current user and return to the login page.
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Convert a relative avatar path into a full URL; absolute URLs are used as they are.
  const avatarSrc = avatar
    ? avatar.startsWith('http')
      ? avatar
      : `${API_ORIGIN}${avatar}`
    : '';

  // Combine the available city and state values for the profile summary.
  const locationText = [form.city || form.preferredCity, form.state]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="min-h-screen bg-brand-cream">
      {/* Standard Navbar */}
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

      {/* Banner welcomes the user and provides a shortcut to the editable profile form. */}
      <div className="relative h-56 overflow-hidden">
        <img
          src="/house4.webp"
          alt="Modern house"
          className="w-full h-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1b5e52]/95 via-[#1b5e52]/80 to-transparent" />

        <div className="relative max-w-6xl mx-auto px-6 h-full flex flex-col justify-center text-white">
          <h1 className="text-3xl font-bold">
            Hello {form.firstName || user?.name?.split(' ')[0] || 'there'}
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
          </div>
        </div>
      </div>

      {/* Main area contains the account form on the left and profile summary on the right. */}
      <main className="max-w-6xl mx-auto px-6 -mt-10 pb-12 relative z-10">
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Account form: personal information, contact details, preferences, and save action. */}
          <form
            id="profile-form"
            onSubmit={handleSave}
            className="lg:col-span-8 bg-white rounded-xl shadow-sm border p-6"
          >
            <div className="flex items-center justify-between border-b pb-3 mb-5">
              <h2 className="font-serif text-lg font-bold text-gray-900">
                My account
              </h2>
            </div>

            <p className="text-[11px] font-semibold tracking-wider text-gray-400 uppercase mb-3">
              User information
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <Field
                label="Username"
                value={form.username}
                placeholder="Enter username"
                onChange={(v) => update('username', v)}
              />
              <Field label="Email address" value={form.email} disabled />
              <Field
                label="First name"
                value={form.firstName}
                placeholder="Enter first name"
                onChange={(v) => update('firstName', v)}
              />
              <Field
                label="Last name"
                value={form.lastName}
                placeholder="Enter last name"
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
                  placeholder="Enter address"
                  onChange={(v) => update('addressLine', v)}
                />
              </div>
              <Field
                label="City"
                value={form.city}
                placeholder="Enter city"
                onChange={(v) => update('city', v)}
              />
              <Field
                label="State/Country"
                value={form.state}
                placeholder="Enter state/country"
                onChange={(v) => update('state', v)}
              />
              <Field
                label="PIN Code"
                value={form.pinCode}
                placeholder="Enter PIN"
                onChange={(v) => update('pinCode', v)}
              />
            </div>

            <p className="text-[11px] font-semibold tracking-wider text-gray-400 uppercase mb-3">
              Preferences
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <Field
                label="Preferred City"
                value={form.preferredCity}
                placeholder="Enter preferred city"
                onChange={(v) => update('preferredCity', v)}
              />

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Property Interest
                </label>
                <select
                  value={form.propertyInterest}
                  onChange={(e) => update('propertyInterest', e.target.value)}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select interest</option>
                  {INTERESTS.map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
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

          {/* Profile summary: photo upload/removal, estimate counts, name, location, and bio. */}
          <aside className="lg:col-span-4 bg-white rounded-xl shadow-sm border p-6 relative mt-6 lg:mt-10">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="hidden"
            />

            {/* Clickable avatar; shows the uploaded photo or the user's initials. */}
            <div className="absolute -top-10 left-1/2 -translate-x-1/2">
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

            {/* Buttons and guidance for uploading or removing the profile photo. */}
            <div className="mt-11 text-center">
              <p className="text-sm font-semibold text-gray-900">
                Profile Photo
              </p>

              <span className="inline-block mt-1 px-3 py-0.5 rounded-full bg-green-50 text-green-700 text-[11px] font-medium">
                Upload or change photo
              </span>

              <p className="text-[11px] text-gray-500 mt-2">
                JPG, PNG or WebP · Maximum 5 MB
              </p>

              <div className="flex items-center justify-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={handlePhotoClick}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-green hover:bg-brand-lightgreen text-white text-xs font-medium transition disabled:opacity-60"
                >
                  <span>⬆</span>
                  {uploading ? 'Uploading...' : 'Upload Photo'}
                </button>

                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  disabled={!avatar || removing}
                  className="px-4 py-2 rounded-full border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs font-medium transition disabled:opacity-50"
                >
                  {removing ? 'Removing...' : 'Remove'}
                </button>
              </div>
            </div>

            <hr className="my-5 border-gray-100" />

            {/* Display counts calculated from the user's saved estimate history. */}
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

            {locationText && (
              <p className="text-center text-xs text-gray-500 mt-0.5">
                {locationText}
              </p>
            )}

            <p className="text-center text-[11px] text-gray-600 font-medium mt-2">
              Registered Homeowner / Buyer · NivasValue Member
            </p>

            {form.bio ? (
              <div className="border-t mt-4 pt-4 text-center text-xs text-gray-500 leading-relaxed">
                {expandedBio
                  ? form.bio
                  : form.bio.slice(0, 110) +
                    (form.bio.length > 110 ? '...' : '')}
                {form.bio.length > 110 && (
                  <button
                    type="button"
                    onClick={() => setExpandedBio((v) => !v)}
                    className="block mx-auto mt-1 text-brand-green text-xs font-medium hover:underline"
                  >
                    {expandedBio ? 'Show less' : 'Show more'}
                  </button>
                )}
              </div>
            ) : (
              <p className="border-t mt-4 pt-4 text-center text-xs text-gray-400">
                No bio added yet.
              </p>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}

// Reusable text input used by the profile form to keep field markup consistent.
function Field({
  label,
  value,
  onChange,
  disabled = false,
  placeholder = '',
}) {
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
          disabled
            ? 'bg-gray-50 text-gray-500 cursor-not-allowed'
            : 'bg-white'
        }`}
      />
    </div>
  );
}