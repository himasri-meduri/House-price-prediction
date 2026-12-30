import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

// Main admin dashboard component
export default function Admin() {
  // Get the logged-in admin details and logout function
  const { user, logout } = useAuth();

  // Used to navigate to other pages
  const navigate = useNavigate();

  // Store dashboard statistics and registered users
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);

  // Store error messages and loading status
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Track the currently selected dashboard tab
  const [activeTab, setActiveTab] = useState('Dashboard');

  // Function to load dashboard statistics and user details
  const loadDashboard = async () => {
    setLoading(true);
    setError('');

    try {
      // Fetch dashboard statistics and registered users at the same time
      const [statsRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
      ]);

      // Update the dashboard data
      setStats(statsRes.data);
      setUsers(usersRes.data || []);
    } catch (e) {
      // Display an error if dashboard data cannot be loaded
      setError(e.response?.data?.message || 'Failed to load dashboard');
    } finally {
      // Stop the loading process after the request is completed
      setLoading(false);
    }
  };

  // Load dashboard data when the component first renders
  useEffect(() => {
    loadDashboard();
  }, []);

  // Function to log out the admin
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Function to delete a registered user
  const handleDeleteUser = async (id) => {
    // Ask for confirmation before deleting the user
    if (!window.confirm('Delete this user permanently?')) return;

    try {
      // Send a delete request to the backend
      await api.delete(`/admin/users/${id}`);

      // Remove the deleted user from the displayed user list
      setUsers((prev) => prev.filter((u) => u._id !== id && u.id !== id));

      // Update the registered user count and dashboard user list
      if (stats) {
        setStats((s) => ({
          ...s,
          registeredUsers: Math.max(0, s.registeredUsers - 1),
          users: (s.users || []).filter((u) => u.id !== id),
        }));
      }
    } catch (err) {
      // Display an error if the user cannot be deleted
      setError(err.response?.data?.message || 'Could not delete user');
    }
  };

  // Function to display the date in a readable format
  const formatDate = (d) => {
    if (!d) return '—';

    const date = new Date(d);
    const diff = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diff <= 0) return 'Today';
    if (diff === 1) return 'Yesterday';

    return `${diff} days ago`;
  };

  // Display a loading message while dashboard data is being fetched
  if (loading) {
    return <div className="p-10 text-sm text-gray-500">Loading dashboard...</div>;
  }

  // Get the model performance details from the dashboard statistics
  const modelMetrics = stats?.modelMetrics || [];

  return (
    // Main admin dashboard container
    <div className="min-h-screen bg-brand-cream">

      {/* Top navigation bar */}
      <nav className="bg-white border-b px-6 py-3 flex items-center justify-between">

        {/* Display the NivasValue logo and name */}
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded bg-brand-green text-white grid place-items-center text-sm font-bold">
            N
          </span>
          <span className="font-serif font-semibold text-brand-green">
            NivasValue
          </span>
        </div>

        {/* Display the available admin dashboard tabs */}
        <div className="flex items-center gap-6 text-sm">
          {['Dashboard', 'Users', 'Datasets', 'Models', 'Activity'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-1 ${
                activeTab === tab
                  ? 'text-brand-green font-medium border-b-2 border-brand-green'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Display admin name and logout option */}
        <div className="flex items-center gap-3 text-sm">
          <span className="text-gray-700">
            Admin · {user?.name || 'Administrator'}
          </span>
          <button
            onClick={handleLogout}
            className="text-gray-500 hover:text-red-600"
          >
            Log out
          </button>
        </div>
      </nav>

      {/* Main dashboard content */}
      <main className="p-6 md:p-10 max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900">Admin overview</h1>
        <p className="text-sm text-gray-500 mt-1 mb-6">
          Real-time data from registered users, MongoDB estimates, and trained ML models.
        </p>

        {/* Display an error message if an API request fails */}
        {error && (
          <p className="text-red-600 bg-red-50 border border-red-200 rounded p-3 mb-6">
            {error}
          </p>
        )}

        {/* Show the dashboard overview when the Dashboard tab is active */}
        {stats && activeTab === 'Dashboard' && (
          <DashboardView
            stats={stats}
            modelMetrics={modelMetrics}
            formatDate={formatDate}
          />
        )}

        {/* Show the registered users list */}
        {activeTab === 'Users' && (
          <UsersView users={users} onDelete={handleDeleteUser} formatDate={formatDate} />
        )}

        {/* Show dataset information */}
        {activeTab === 'Datasets' && <DatasetsView stats={stats} />}

        {/* Show trained model details and performance */}
        {activeTab === 'Models' && (
          <ModelsView stats={stats} modelMetrics={modelMetrics} />
        )}

        {/* Show recent user activity */}
        {activeTab === 'Activity' && (
          <ActivityView stats={stats} users={users} formatDate={formatDate} />
        )}
      </main>
    </div>
  );
}

/* ================= DASHBOARD VIEW ================= */

// Component to display the main dashboard statistics and information
function DashboardView({ stats, modelMetrics, formatDate }) {
  return (
    <>
      {/* Display important statistics in separate cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Registered users"
          value={Number(stats.registeredUsers || 0).toLocaleString()}
        />
        <StatCard
          label="Predictions this month"
          value={Number(stats.predictionsThisMonth || 0).toLocaleString()}
        />
        <StatCard
          label="Dataset records"
          value={Number(stats.datasetRecords || 0).toLocaleString()}
        />
        <StatCard
          label="Best model R²"
          value={stats.bestModelR2 ?? 0}
        />
      </div>

      {/* Display model performance and prediction information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

        {/* Model performance table */}
        <div className="lg:col-span-2 bg-white rounded-xl p-5 shadow-sm border">
          <h2 className="font-semibold text-gray-900 mb-1">
            Model performance
          </h2>
          <p className="text-xs text-gray-500 mb-4">
            Higher R² is better. Lower MAE and RMSE are better. Errors in ₹ lakh.
          </p>

          {/* Display the performance metrics of each trained model */}
          <table className="w-full text-sm">
            <thead className="text-xs text-gray-400 uppercase">
              <tr>
                <th className="text-left pb-2">Algorithm</th>
                <th className="text-right pb-2">R²</th>
                <th className="text-right pb-2">MAE</th>
                <th className="text-right pb-2">RMSE</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {modelMetrics.length === 0 ? (
                // Display a message when no model metrics are available
                <tr>
                  <td colSpan={4} className="py-4 text-center text-gray-400 text-xs">
                    No model metrics found. Run python train_model.py in ml/
                  </td>
                </tr>
              ) : (
                // Display the metrics of each model
                modelMetrics.map((m) => (
                  <tr key={m.name} className={m.active ? 'font-medium' : ''}>
                    <td className="py-2">
                      {m.name}
                      {m.active ? ' (active)' : ''}
                    </td>
                    <td className="text-right">{m.r2}</td>
                    <td className="text-right">{m.maeLakh}</td>
                    <td className="text-right">{m.rmseLakh}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Prediction error information */}
        <div className="bg-white rounded-xl p-5 shadow-sm border">
          <h2 className="font-semibold text-gray-900 mb-1">Prediction error</h2>
          <p className="text-xs text-gray-500 mb-4">
            Actual vs predicted on test split
          </p>
          <div className="h-48 bg-gray-50 rounded flex flex-col items-center justify-center text-xs text-gray-400 px-4 text-center">
            <p className="font-medium text-gray-600">
              Best R²: {stats.bestModelR2}
            </p>
            <p className="mt-1">
              MAE / RMSE shown in the table come from real test evaluation in Python.
            </p>
          </div>
        </div>
      </div>

      {/* Display dataset details and recent user information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Dataset and preprocessing information */}
        <div className="bg-white rounded-xl p-5 shadow-sm border">
          <h2 className="font-semibold text-gray-900 mb-1">
            Dataset and preprocessing
          </h2>
          <p className="text-xs text-gray-500 mb-4">
            ml/housing.csv · {Number(stats.datasetRecords || 0).toLocaleString()} records
          </p>

          {/* Display dataset and model details */}
          <ul className="text-sm space-y-2 mb-4">
            <li className="flex justify-between">
              <span>Total training rows</span>
              <span className="font-medium text-brand-green">
                {Number(stats.datasetRecords || 0).toLocaleString()}
              </span>
            </li>
            <li className="flex justify-between">
              <span>Models trained</span>
              <span className="font-medium text-brand-green">
                {modelMetrics.length}
              </span>
            </li>
            <li className="flex justify-between">
              <span>Active production model</span>
              <span className="font-medium text-brand-green">
                {modelMetrics.find((m) => m.active)?.name || 'Gradient'}
              </span>
            </li>
            <li className="flex justify-between">
              <span>Preprocessing</span>
              <span className="font-medium text-brand-green">
                Imputed + OneHot + Scaled
              </span>
            </li>
          </ul>

          {/* Show the command used to retrain the models */}
          <div className="text-xs text-gray-400 bg-gray-50 rounded-lg p-3">
            To retrain models, run{' '}
            <code className="text-gray-700">python train_model.py</code> inside the{' '}
            <code className="text-gray-700">ml/</code> folder.
          </div>
        </div>

        {/* Display recent registered users and their activity */}
        <div className="bg-white rounded-xl p-5 shadow-sm border">
          <h2 className="font-semibold text-gray-900 mb-4">
            Users and activity
          </h2>

          <table className="w-full text-sm">
            <thead className="text-xs text-gray-400 uppercase">
              <tr>
                <th className="text-left pb-2">Name</th>
                <th className="text-left pb-2">Role</th>
                <th className="text-left pb-2">Last active</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {/* Display up to five users */}
              {(stats.users || []).slice(0, 5).map((u) => (
                <tr key={u.id}>
                  <td className="py-2">
                    <p className="font-medium text-gray-800">{u.name}</p>
                    <p className="text-xs text-gray-400">{u.email}</p>
                  </td>
                  <td className="py-2 capitalize">{u.role}</td>
                  <td className="py-2">{formatDate(u.lastActive)}</td>
                </tr>
              ))}

              {/* Display a message when there are no registered users */}
              {(stats.users || []).length === 0 && (
                <tr>
                  <td colSpan={3} className="py-4 text-center text-xs text-gray-400">
                    No registered users yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <p className="text-xs text-gray-400 mt-4">
            Total registered users: {stats.registeredUsers}
          </p>
        </div>
      </div>
    </>
  );
}

/* ================= USERS VIEW ================= */

// Component to display all registered users
function UsersView({ users, onDelete, formatDate }) {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border">
      <h2 className="font-serif text-lg font-bold text-gray-900 mb-4">
        All registered users ({users.length})
      </h2>

      {/* Make the table scrollable on smaller screens */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-gray-400 uppercase border-b">
            <tr>
              <th className="text-left pb-2">Name</th>
              <th className="text-left pb-2">Email</th>
              <th className="text-left pb-2">Role</th>
              <th className="text-left pb-2">Joined</th>
              <th className="text-right pb-2">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {/* Display each registered user's details */}
            {users.map((u) => (
              <tr key={u._id || u.id}>
                <td className="py-3 font-medium text-gray-800">
                  {u.name || '—'}
                </td>
                <td className="py-3 text-gray-600">{u.email}</td>
                <td className="py-3 capitalize">{u.role || 'user'}</td>
                <td className="py-3 text-gray-500">
                  {formatDate(u.createdAt)}
                </td>
                <td className="py-3 text-right">
                  {/* Delete the selected user */}
                  <button
                    onClick={() => onDelete(u._id || u.id)}
                    className="text-red-600 hover:underline text-xs font-medium"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}

            {/* Display a message when no users are available */}
            {users.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-xs text-gray-400">
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ================= DATASETS VIEW ================= */

// Component to display housing dataset and preprocessing details
function DatasetsView({ stats }) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border max-w-3xl">
      <h2 className="font-serif text-lg font-bold text-gray-900 mb-2">
        Dataset & preprocessing
      </h2>
      <p className="text-sm text-gray-500 mb-5">
        Housing dataset used to train the 4 regression models.
      </p>

      {/* Display information about the dataset */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <InfoBox label="File" value="ml/housing.csv" />
        <InfoBox
          label="Total records"
          value={Number(stats?.datasetRecords || 0).toLocaleString()}
        />
        <InfoBox label="Target column" value="price (₹)" />
        <InfoBox
          label="Categorical features"
          value="city, locality, property_type, furnishing, parking"
        />
        <InfoBox
          label="Numeric features"
          value="area, bedrooms, bathrooms, floors, age, amenities_count"
        />
        <InfoBox
          label="Pipeline"
          value="SimpleImputer → OneHotEncoder / StandardScaler → Regressor"
        />
      </div>

      {/* Display the commands required to retrain the prediction models */}
      <div className="mt-6 p-4 rounded-lg bg-brand-cream text-xs text-gray-600">
        <p className="font-semibold text-gray-800 mb-1">How to retrain</p>
        <pre className="whitespace-pre-wrap">
{`cd ml
.\venv\Scripts\Activate.ps1
python generate_dataset.py   # optional: regenerate housing.csv
python train_model.py        # saves .pkl models + metrics.json`}
        </pre>
      </div>
    </div>
  );
}

/* ================= MODELS VIEW ================= */

// Component to display trained model details and evaluation metrics
function ModelsView({ stats, modelMetrics }) {
  return (
    <div className="space-y-6">

      {/* Display the performance of all trained models */}
      <div className="bg-white rounded-xl p-5 shadow-sm border">
        <h2 className="font-serif text-lg font-bold text-gray-900 mb-1">
          Trained models
        </h2>
        <p className="text-xs text-gray-500 mb-4">
          Real test-set evaluation metrics read from ml/models/metrics.json.
        </p>

        <table className="w-full text-sm">
          <thead className="text-xs text-gray-400 uppercase border-b">
            <tr>
              <th className="text-left pb-2">Algorithm</th>
              <th className="text-left pb-2">File</th>
              <th className="text-right pb-2">R²</th>
              <th className="text-right pb-2">MAE (₹ L)</th>
              <th className="text-right pb-2">RMSE (₹ L)</th>
              <th className="text-right pb-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {/* Display the details of each trained model */}
            {modelMetrics.map((m) => (
              <tr key={m.name}>
                <td className="py-3 font-medium text-gray-800">{m.name}</td>
                <td className="py-3 text-xs text-gray-500">{m.file}</td>
                <td className="py-3 text-right">{m.r2}</td>
                <td className="py-3 text-right">{m.maeLakh}</td>
                <td className="py-3 text-right">{m.rmseLakh}</td>
                <td className="py-3 text-right">
                  {/* Highlight the currently active model */}
                  {m.active ? (
                    <span className="px-2 py-0.5 rounded-full bg-brand-green text-white text-[11px]">
                      Active
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">Ready</span>
                  )}
                </td>
              </tr>
            ))}

            {/* Display a message when model metrics are unavailable */}
            {modelMetrics.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-xs text-gray-400">
                  No metrics.json found. Train models in ml/ first.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Display information about the active prediction model */}
      <div className="bg-white rounded-xl p-5 shadow-sm border max-w-2xl">
        <h3 className="font-semibold text-gray-900 mb-2">Active model</h3>
        <p className="text-sm text-gray-600">
          <strong>{modelMetrics.find((m) => m.active)?.name || 'Gradient'}</strong>{' '}
          is served through the Flask API at{' '}
          <code className="text-gray-800">http://localhost:8000/predict</code>.
        </p>
        <p className="text-xs text-gray-400 mt-2">
          Best R²: {stats?.bestModelR2 ?? '—'}
        </p>
      </div>
    </div>
  );
}

/* ================= ACTIVITY VIEW ================= */

// Component to display recent user activity and platform statistics
function ActivityView({ stats, users, formatDate }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

      {/* Display the recently active users */}
      <div className="bg-white rounded-xl p-5 shadow-sm border">
        <h2 className="font-serif text-lg font-bold text-gray-900 mb-4">
          Recent user activity
        </h2>

        <ul className="divide-y text-sm">
          {/* Display up to ten users with their latest activity date */}
          {users.slice(0, 10).map((u) => (
            <li key={u._id || u.id} className="py-3 flex justify-between gap-3">
              <div>
                <p className="font-medium text-gray-800">
                  {u.name || u.email}
                </p>
                <p className="text-xs text-gray-400">{u.email}</p>
              </div>
              <span className="text-xs text-gray-500 whitespace-nowrap">
                {formatDate(u.updatedAt || u.createdAt)}
              </span>
            </li>
          ))}

          {/* Display a message when no user activity is available */}
          {users.length === 0 && (
            <li className="py-4 text-xs text-gray-400">No activity yet.</li>
          )}
        </ul>
      </div>

      {/* Display an overview of platform statistics */}
      <div className="bg-white rounded-xl p-5 shadow-sm border">
        <h2 className="font-serif text-lg font-bold text-gray-900 mb-4">
          Platform summary
        </h2>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Total users</span>
            <span className="font-medium">{stats?.registeredUsers || 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Total predictions saved</span>
            <span className="font-medium">{stats?.predictionsThisMonth || 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Feedback notes</span>
            <span className="font-medium">{stats?.recentFeedback || 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Active ML model</span>
            <span className="font-medium text-brand-green">
              {(stats?.modelMetrics || []).find((m) => m.active)?.name ||
                'Gradient'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= SHARED ================= */

// Reusable card component for displaying dashboard statistics
function StatCard({ label, value }) {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-2xl font-bold text-brand-green mt-1">{value}</p>
    </div>
  );
}

// Reusable component for displaying dataset information
function InfoBox({ label, value }) {
  return (
    <div className="border rounded-lg p-3 bg-gray-50">
      <p className="text-[11px] uppercase text-gray-400 font-semibold">
        {label}
      </p>
      <p className="text-sm text-gray-800 mt-1">{value}</p>
    </div>
  );
}