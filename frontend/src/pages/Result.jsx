// Import useEffect to perform actions when the component loads or its data changes.
import { useEffect, useState } from 'react';

// Import navigation tools from React Router.
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

// Import API configuration to communicate with the backend.
import api from '../api';

// Import authentication functions and logged-in user details.
import { useAuth } from '../context/AuthContext';

// Import the function used to export an estimate as a PDF.
import { exportEstimatePDF } from '../utils/exportPdf';

export default function Result() {
  // Get the logged-in user's details and logout function.
  const { user, logout } = useAuth();

  // Access the data passed from the previous page.
  const location = useLocation();

  // Get the estimate ID from the URL.
  const params = useParams();

  // Used to navigate between application pages.
  const navigate = useNavigate();

  // Store the estimate received from the previous page, if available.
  const [estimate, setEstimate] = useState(location.state?.estimate || null);

  // Show loading when estimate data needs to be fetched using its ID.
  const [loading, setLoading] = useState(!location.state?.estimate && !!params.id);

  // Store error messages when an operation fails.
  const [error, setError] = useState('');

  // Store whether the current estimate is saved or not.
  const [saved, setSaved] = useState(location.state?.estimate?.saved || false);

  // Store the selected feedback rating and written comment.
  const [rating, setRating] = useState('');
  const [feedback, setFeedback] = useState('');

  // Track whether feedback has been successfully submitted.
  const [sent, setSent] = useState(false);

  // Track whether feedback is currently being submitted.
  const [sending, setSending] = useState(false);

  // Fetch estimate details when they are not already available.
  useEffect(() => {
    // Stop if estimate data already exists or there is no estimate ID.
    if (estimate || !params.id) return;

    // Show the loading message while fetching estimate details.
    setLoading(true);

    // Request the estimate details from the backend using its ID.
    api
      .get(`/estimate/${params.id}`)
      .then((r) => {
        // Store the received estimate details.
        setEstimate(r.data);

        // Update the saved status based on the received data.
        setSaved(!!r.data.saved);
      })
      .catch((e) => {
        // Display an error if the estimate could not be found.
        setError(e.response?.data?.message || 'Estimate not found');
      })
      .finally(() => {
        // Hide the loading message after the request finishes.
        setLoading(false);
      });
  }, [params.id, estimate]);

  // Redirect to the estimate page if no estimate data or ID is available.
  useEffect(() => {
    if (!estimate && !params.id) navigate('/estimate', { replace: true });
  }, [estimate, params.id, navigate]);

  // Display a loading message while estimate details are being fetched.
  if (loading) return <div className="p-10 text-sm text-gray-500">Loading estimate...</div>;

  // Display an error message and a link to return to the estimate page.
  if (error) {
    return (
      <div className="p-10">
        <p className="text-red-600 mb-3">{error}</p>
        <Link to="/estimate" className="text-brand-green underline">Back to Estimate</Link>
      </div>
    );
  }

  // Do not display the result page if estimate data is unavailable.
  if (!estimate) return null;

  // Convert the predicted property price into a number.
  const price = Number(estimate.estimatedPrice || 0);

  // Convert the property area into a number and use 1 if the value is missing.
  const area = Number(estimate.area) || 1;

  // Convert the estimated price into lakhs and keep one decimal place.
  const priceLakh = (price / 100000).toFixed(1);

  // Calculate the lower end of the estimated price range (7.5% less).
  const lowLakh = ((price * 0.925) / 100000).toFixed(1);

  // Calculate the upper end of the estimated price range (7.5% more).
  const highLakh = ((price * 1.075) / 100000).toFixed(1);

  // Calculate the estimated price per square foot.
  const perSqft = Math.round(price / area);

  // Display a readable prediction model name.
  const modelLabel =
    estimate.model === 'Gradient'
      ? 'Gradient Boosting'
      : estimate.model || 'Gradient Boosting';

  // Handle logout and redirect the user to the login page.
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Save or remove the current estimate from the user's saved estimates.
  const handleSave = async () => {
    // Stop if the estimate does not have an ID.
    if (!estimate._id) return;

    try {
      // Send a request to update the saved status in the backend.
      const { data } = await api.patch(`/estimate/${estimate._id}/save`);

      // Update the saved status shown on the page.
      setSaved(!!data.saved);

      // Also update the saved status inside the estimate data.
      setEstimate((prev) => ({ ...prev, saved: !!data.saved }));
    } catch (e) {
      // Display an error if the estimate could not be saved or updated.
      setError(e.response?.data?.message || 'Could not save estimate');
    }
  };

  // Handle submission of the user's feedback.
  const handleFeedback = async (e) => {
    // Prevent the default browser form submission behavior.
    e.preventDefault();

    // Check whether the user has selected a rating or entered a comment.
    if (!rating && !feedback.trim()) {
      setError('Choose a rating or write a short comment first');
      return;
    }

    // Clear previous errors and show the sending state.
    setError('');
    setSending(true);

    try {
      // Send the estimate ID, rating and comment to the backend.
      await api.post('/feedback', {
        estimateId: estimate._id,
        rating,
        comment: feedback,
      });

      // Mark feedback as successfully submitted.
      setSent(true);

      // Clear the comment field after successful submission.
      setFeedback('');
    } catch (err) {
      // Display an error if feedback submission fails.
      setError(err.response?.data?.message || 'Could not send feedback');
    } finally {
      // Stop the sending state after the request finishes.
      setSending(false);
    }
  };

  return (
    // Main container for the estimate result page.
    <div className="min-h-screen bg-brand-cream">

      {/* NAVBAR */}
      <header className="bg-white border-b px-8 py-3 flex items-center justify-between">

        {/* NivasValue logo and application name. */}
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded bg-brand-green text-white grid place-items-center font-bold">N</span>
          <span className="font-serif text-lg font-semibold text-gray-900">NivasValue</span>
        </div>

        {/* Navigation links to the main user pages. */}
        <nav className="flex items-center gap-8 text-sm">
          <Link to="/estimate" className="text-gray-500 hover:text-gray-800">Estimate</Link>
          <Link to="/compare" className="text-gray-500 hover:text-gray-800">Compare</Link>
          <Link to="/history" className="text-gray-500 hover:text-gray-800">History</Link>
          <Link to="/profile" className="text-gray-500 hover:text-gray-800">Profile</Link>
        </nav>

        {/* Display the logged-in user's name and logout option. */}
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-700">User · {user?.name?.toLowerCase() || 'user'}</span>
          <button onClick={handleLogout} className="text-gray-500 hover:text-red-600">Log out</button>
        </div>
      </header>

      {/* MAIN RESULT CONTENT */}
      <main className="max-w-6xl mx-auto px-6 py-8">

        {/* Display any error messages from saving or feedback operations. */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        {/* Arrange the price result and feedback sections in two columns on large screens. */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

          {/* LEFT SECTION */}
          <div className="lg:col-span-2 space-y-6">

            {/* Display the predicted property price and available actions. */}
            <div className="bg-brand-green text-white rounded-2xl p-7 flex flex-col md:flex-row justify-between gap-6">
              <div>
                {/* Show the property type, bedroom count and locality. */}
                <p className="text-sm text-green-100">
                  Estimate for · {estimate.bedrooms} BHK, {estimate.locality}
                </p>

                {/* Display the predicted property price in lakhs. */}
                <h1 className="text-4xl md:text-5xl font-serif font-bold mt-2">
                  ₹{priceLakh} lakh
                </h1>

                {/* Display the estimated price range, price per square foot and model name. */}
                <p className="text-xs text-green-100 mt-3">
                  Likely range ₹{lowLakh}–₹{highLakh} L · ₹{perSqft.toLocaleString('en-IN')} per sq ft · {modelLabel}
                </p>
              </div>

              {/* Buttons for downloading, saving and comparing the estimate. */}
              <div className="flex flex-col gap-2.5 w-full md:w-52">

                {/* Export the current estimate details as a PDF file. */}
                <button
                  onClick={() => exportEstimatePDF(estimate, user)}
                  className="w-full py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium transition"
                >
                  Export PDF
                </button>

                {/* Save the estimate or remove it from saved estimates. */}
                <button
                  onClick={handleSave}
                  className="w-full py-2.5 rounded-lg bg-white text-gray-800 hover:bg-gray-100 text-sm font-medium transition"
                >
                  {saved ? 'Saved ★' : 'Save estimate'}
                </button>

                {/* Navigate to the comparison page with the current estimate selected. */}
                <Link
                  to="/compare"
                  state={{ preselectId: estimate._id }}
                  className="w-full py-2.5 rounded-lg bg-white text-gray-800 hover:bg-gray-100 text-sm font-medium transition text-center"
                >
                  Add to compare
                </Link>
              </div>
            </div>

            {/* Display the details entered by the user for the property. */}
            <div className="bg-white rounded-2xl border p-7">
              <h2 className="font-serif text-xl font-bold text-gray-900 mb-4">
                Property details
              </h2>

              {/* Arrange property information in a responsive grid. */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">

                {/* Display individual property details using the Detail component. */}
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

                {/* Display the selected amenities or None if no amenities were selected. */}
                <Detail
                  label="Amenities"
                  value={estimate.amenities?.length ? estimate.amenities.join(', ') : 'None'}
                />

                {/* Display the prediction model used for this estimate. */}
                <Detail label="Model" value={modelLabel} />
              </div>
            </div>
          </div>

          {/* RIGHT SECTION */}
          <aside className="space-y-6">

            {/* Feedback section where users can rate the predicted price. */}
            <div className="bg-white rounded-2xl border p-6">
              <h2 className="font-serif text-lg font-bold text-gray-900 mb-3">
                Does this feel right?
              </h2>

              {/* Display three feedback rating options. */}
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

              {/* Optional text area for additional feedback. */}
              <label className="block text-xs font-medium text-gray-500 uppercase mb-1.5">
                Tell us more (optional)
              </label>
              <textarea
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                className="w-full border rounded-lg p-3 text-sm mb-3 focus:outline-none focus:ring-1 focus:ring-brand-green"
              />

              {/* Submit the selected rating and written feedback. */}
              <button
                type="button"
                onClick={handleFeedback}
                disabled={sending}
                className="w-full py-2.5 rounded-lg bg-orange-300 hover:bg-orange-400 text-white text-sm font-medium transition disabled:opacity-60"
              >
                {sending ? 'Sending...' : sent ? 'Feedback sent — thank you!' : 'Send feedback'}
              </button>
            </div>

            {/* Link to view all previously created estimates. */}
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

// Reusable component to display one property detail.
function Detail({ label, value }) {
  return (
    <div>
      {/* Display the property detail label. */}
      <p className="text-[11px] text-gray-400 uppercase">{label}</p>

      {/* Display the corresponding property value. */}
      <p className="font-medium text-gray-900 mt-0.5">{value}</p>
    </div>
  );
}