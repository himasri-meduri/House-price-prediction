
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

// Remove the /api part from the API URL to get the backend server address.
const API_ORIGIN = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '')
  : 'http://localhost:5000';

// List of cities available in the profile preferences.
const CITIES = ['Vijayawada', 'Hyderabad', 'Visakhapatnam', 'Guntur', 'Warangal'];

// List of property types users can select as their interest.
const INTERESTS = [
  'Apartment / Independent House',
  'Villa',
  'Plot',
  'Commercial',
];

export default function Profile() {
  // Get the logged-in user's details, update function, and logout function.
  const { user, setUser, logout } = useAuth();

  // Used to navigate between application pages.
  const navigate = useNavigate();

  // Reference used to open the hidden profile photo input.
  const fileInputRef = useRef(null);

  // Store the user's profile picture and photo upload status.
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [uploading, setUploading] = useState(false);

  // Store the user's estimate statistics.
  const [stats, setStats] = useState({
    totalEstimates: 0,
    savedEstimates: 0,
    favorites: 0,
  });

  // Control whether the complete profile bio is displayed.
  const [expandedBio, setExpandedBio] = useState(false);

  // Track the profile saving process and its success message.
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  // Store error messages when an operation fails.
  const [error, setError] = useState('');

  // Split the user's full name into first name and last name.
  const nameParts = (user?.name || '').trim().split(' ');

  // Store all profile information in one state object.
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

  // Update the profile form whenever the logged-in user details change.
  useEffect(() => {
    if (!user) return;

    // Update the profile picture.
    setAvatar(user.avatar || '');

    // Split the updated user name into separate parts.
    const parts = (user.name || '').trim().split(' ');

    // Fill the profile form with the latest user information.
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

  // Fetch the user's estimate history to calculate profile statistics.
  useEffect(() => {
    api
      .get('/estimate/history')
      .then((r) => {
        const list = r.data || [];

        // Count the estimates marked as saved.
        const savedCount = list.filter((e) => e.saved).length;

        // Update the total, saved, and favorite estimate counts.
        setStats({
          totalEstimates: list.length,
          savedEstimates: savedCount,
          favorites: savedCount,
        });
      })
      .catch(() => {});
  }, []);

  // Update a particular field in the profile form.
  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  // Combine the first name and last name into the full name.
  const fullName =
    `${form.firstName} ${form.lastName}`.trim() || user?.name || 'User';

  // Generate initials from the user's name for the profile picture.
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // Open the file selection window when the user clicks the photo button.
  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  // Upload the selected profile picture to the backend.
  const handlePhotoChange = async (e) => {
    // Get the first selected image file.
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setUploading(true);

    try {
      // Create FormData to send the image file to the server.
      const fd = new FormData();
      fd.append('avatar', file);

      // Send the selected image to the avatar upload API.
      const { data } = await api.post('/auth/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Update the profile picture with the uploaded image.
      setAvatar(data.avatar);

      // Update the user's profile picture in the authentication context.
      if (setUser) setUser((prev) => ({ ...prev, avatar: data.avatar }));
    } catch (err) {
      // Display an error if the image upload fails.
      setError(err.response?.data?.message || 'Could not upload photo');
    } finally {
      // Stop the uploading status and clear the file input.
      setUploading(false);
      e.target.value = '';
    }
  };

  // Save the updated profile information.
  const handleSave = async (e) => {
    e.preventDefault();

    // Clear previous messages before saving.
    setError('');
    setSavedMsg('');
    setSaving(true);

    try {
      // Send the updated profile information to the backend.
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

      // Update the authentication context with the latest profile details.
      if (setUser) setUser((prev) => ({ ...prev, ...data }));

      // Display a success message after saving the profile.
      setSavedMsg('Changes saved');

      // Automatically hide the success message after 2.5 seconds.
      setTimeout(() => setSavedMsg(''), 2500);
    } catch (err) {
      // Display an error if the profile update fails.
      setError(err.response?.data?.message || 'Could not update profile');
    } finally {
      // Stop the saving status.
      setSaving(false);
    }
  };

  // Log out the user and redirect to the login page.
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Prepare the profile picture URL for display.
  const avatarSrc = avatar
    ? avatar.startsWith('http')
      ? avatar
      : `${API_ORIGIN}${avatar}`
    : '';

  return (
    <div className="min-h-screen bg-brand-cream">

      {/* NAVBAR: Website logo and navigation links */}
      <header className="bg-white border-b px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded bg-brand-green text-white grid place-items-center font-bold">
            N
          </span>
          <span className="font-serif text-lg font-semibold text-gray-900">
            NivasValue
          </span>
        </div>

        {/* Navigation links to the main application pages */}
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

          {/* Highlight the currently active Profile page */}
          <button className="text-orange-700 font-medium border-b-2 border-orange-700 pb-0.5">
            Profile
          </button>
        </nav>

        {/* Display the logged-in user's name and logout option */}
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

      {/* HERO BANNER: Display a welcome message with a house background */}
      <div className="relative h-56 overflow-hidden">
        <img
          src="/house4.webp"
          alt="Modern house"
          className="w-full h-full object-cover object-right"
        />

        {/* Add a green gradient overlay over the background image */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#1b5e52]/95 via-[#1b5e52]/80 to-transparent" />

        <div className="relative max-w-6xl mx-auto px-6 h-full flex flex-col justify-center text-white">
          {/* Welcome the user using their first name */}
          <h1 className="text-3xl font-bold">
            Hello {form.firstName || 'there'}
          </h1>
          <p className="text-sm text-white/85 mt-2 max-w-md">
            This is your profile page. Manage your personal details, saved
            properties, and estimated values.
          </p>

          {/* Profile action buttons */}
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

            {/* Settings button */}
            <button
              type="button"
              className="px-4 py-2 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition"
            >
              Settings
            </button>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT: Profile form and user summary */}
      <main className="max-w-6xl mx-auto px-6 -mt-10 pb-12 relative z-10">

        {/* Display an error message if any profile operation fails */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* LEFT SECTION: Form for editing personal information */}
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

            {/* USER INFORMATION: Username, email, and name fields */}
            <p className="text-[11px] font-semibold tracking-wider text-gray-400 uppercase mb-3">
              User information
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <Field
                label="Username"
                value={form.username}
                onChange={(v) => update('username', v)}
              />

              {/* Email field is displayed but cannot be edited */}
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

            {/* CONTACT AND LOCATION: Address and location details */}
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

            {/* PREFERENCES: Allow users to select their property interests */}
            <p className="text-[11px] font-semibold tracking-wider text-gray-400 uppercase mb-3">
              Preferences
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">

              {/* Select the user's preferred city */}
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

              {/* Select the type of property the user is interested in */}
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

              {/* Mobile number input field */}
              <Field
                label="Mobile"
                value={form.mobile}
                placeholder="+91 98765 43210"
                onChange={(v) => update('mobile', v)}
              />
            </div>

            {/* Save the updated profile information */}
            <div className="flex items-center gap-3 pt-2 border-t">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-md bg-[#1b8a6b] hover:bg-[#166e56] text-white text-sm font-medium transition disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>

              {/* Display a success message after saving */}
              {savedMsg && (
                <span className="text-xs text-brand-green font-medium">
                  {savedMsg}
                </span>
              )}
            </div>
          </form>

          {/* RIGHT SECTION: Profile summary and photo upload */}
          <aside className="lg:col-span-4 bg-white rounded-xl shadow-sm border p-6 relative mt-6 lg:mt-10">

            {/* Hidden file input used to select a profile picture */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />

            {/* PROFILE PHOTO: Display the uploaded photo or user initials */}
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex flex-col items-center">
              <button
                type="button"
                onClick={handlePhotoClick}
                disabled={uploading}
                className="w-20 h-20 rounded-full border-4 border-white bg-gradient-to-br from-gray-200 to-gray-300 shadow flex items-center justify-center relative overflow-hidden hover:opacity-90 transition"
                title="Change photo"
              >
                {avatarSrc ? (
                  // Show the uploaded profile picture.
                  <img
                    src={avatarSrc}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  // Show the user's initials if no photo is uploaded.
                  <span className="text-2xl font-bold text-gray-700">
                    {initials}
                  </span>
                )}

                {/* Display initials or a loading symbol on the photo */}
                <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-orange-100 text-orange-800 text-[9px] font-bold grid place-items-center border border-white">
                  {uploading ? '…' : initials}
                </span>
              </button>
            </div>

            {/* Button to change the profile picture */}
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

            {/* Additional profile action buttons */}
            <div className="flex justify-between text-xs mb-5 mt-2">
              <button className="px-3 py-1 rounded border text-gray-700 hover:bg-gray-50">
                Connect
              </button>
              <button className="px-3 py-1 rounded border text-gray-700 hover:bg-gray-50">
                Message
              </button>
            </div>

            {/* Display the user's estimate statistics */}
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

            {/* Display the user's name and location */}
            <h3 className="font-serif text-center font-bold text-gray-900 text-base">
              {fullName}
            </h3>
            <p className="text-center text-xs text-gray-500 mt-0.5">
              {form.city}, {form.state}
            </p>
            <p className="text-center text-[11px] text-gray-600 font-medium mt-2">
              Registered Homeowner / Buyer · NivasValue Member
            </p>

            {/* Display the user's bio with a show more/show less option */}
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

// Reusable input field component used throughout the profile form.
function Field({ label, value, onChange, disabled = false, placeholder = '' }) {
  return (
    <div>
      {/* Display the field label */}
      <label className="block text-xs font-medium text-gray-600 mb-1">
        {label}
      </label>

      {/* Display the input and handle its value changes */}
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
