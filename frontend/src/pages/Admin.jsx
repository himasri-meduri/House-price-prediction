import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function Admin() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Dashboard');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data || []);
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user permanently?')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      setUsers((prev) => prev.filter((u) => u._id !== id && u.id !== id));
      if (stats) {
        setStats((s) => ({
          ...s,
          registeredUsers: Math.max(0, s.registeredUsers - 1),
          users: (s.users || []).filter((u) => u.id !== id),
        }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete user');
    }
  };

  const formatDate = (d) => {
    if (!d) return '—';
    const date = new Date(d);
    const diff = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diff <= 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    return `${diff} days ago`;
  };

  if (loading) {
    return <div className="p-10 text-sm text-gray-500">Loading dashboard...</div>;
  }

  const modelMetrics = stats?.modelMetrics || [];

  return (
    <div className="min-h-screen bg-brand-cream">
      {/* Top Nav */}
      <nav className="bg-white border-b px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded bg-brand-green text-white grid place-items-center text-sm font-bold">
            N
          </span>
          <span className="font-serif font-semibold text-brand-green">
            NivasValue
          </span>
        </div>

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

      {/* Main */}
      <main className="p-6 md:p-10 max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900">Admin overview</h1>
        <p className="text-sm text-gray-500 mt-1 mb-6">
          Real-time data from registered users, MongoDB estimates, and trained ML models.
        </p>

        {error && (
          <p className="text-red-600 bg-red-50 border border-red-200 rounded p-3 mb-6">
            {error}
          </p>
        )}

        {stats && activeTab === 'Dashboard' && (
          <DashboardView
            stats={stats}
            modelMetrics={modelMetrics}
            formatDate={formatDate}
          />
        )}

        {activeTab === 'Users' && (
          <UsersView users={users} onDelete={handleDeleteUser} formatDate={formatDate} />
        )}

        {activeTab === 'Datasets' && <DatasetsView stats={stats} />}

        {activeTab === 'Models' && (
          <ModelsView stats={stats} modelMetrics={modelMetrics} />
        )}

        {activeTab === 'Activity' && (
          <ActivityView stats={stats} users={users} formatDate={formatDate} />
        )}
      </main>
    </div>
  );
}

/* ================= DASHBOARD VIEW ================= */
function DashboardView({ stats, modelMetrics, formatDate }) {
  return (
    <>
      {/* Stat Cards */}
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

      {/* Middle Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white rounded-xl p-5 shadow-sm border">
          <h2 className="font-semibold text-gray-900 mb-1">
            Model performance
          </h2>
          <p className="text-xs text-gray-500 mb-4">
            Higher R² is better. Lower MAE and RMSE are better. Errors in ₹ lakh.
          </p>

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
                <tr>
                  <td colSpan={4} className="py-4 text-center text-gray-400 text-xs">
                    No model metrics found. Run python train_model.py in ml/
                  </td>
                </tr>
              ) : (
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

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border">
          <h2 className="font-semibold text-gray-900 mb-1">
            Dataset and preprocessing
          </h2>
          <p className="text-xs text-gray-500 mb-4">
            ml/housing.csv · {Number(stats.datasetRecords || 0).toLocaleString()} records
          </p>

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

          <div className="text-xs text-gray-400 bg-gray-50 rounded-lg p-3">
            To retrain models, run{' '}
            <code className="text-gray-700">python train_model.py</code> inside the{' '}
            <code className="text-gray-700">ml/</code> folder.
          </div>
        </div>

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
function UsersView({ users, onDelete, formatDate }) {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border">
      <h2 className="font-serif text-lg font-bold text-gray-900 mb-4">
        All registered users ({users.length})
      </h2>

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
                  <button
                    onClick={() => onDelete(u._id || u.id)}
                    className="text-red-600 hover:underline text-xs font-medium"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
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
function DatasetsView({ stats }) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border max-w-3xl">
      <h2 className="font-serif text-lg font-bold text-gray-900 mb-2">
        Dataset & preprocessing
      </h2>
      <p className="text-sm text-gray-500 mb-5">
        Housing dataset used to train the 4 regression models.
      </p>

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
function ModelsView({ stats, modelMetrics }) {
  return (
    <div className="space-y-6">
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
            {modelMetrics.map((m) => (
              <tr key={m.name}>
                <td className="py-3 font-medium text-gray-800">{m.name}</td>
                <td className="py-3 text-xs text-gray-500">{m.file}</td>
                <td className="py-3 text-right">{m.r2}</td>
                <td className="py-3 text-right">{m.maeLakh}</td>
                <td className="py-3 text-right">{m.rmseLakh}</td>
                <td className="py-3 text-right">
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
function ActivityView({ stats, users, formatDate }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl p-5 shadow-sm border">
        <h2 className="font-serif text-lg font-bold text-gray-900 mb-4">
          Recent user activity
        </h2>

        <ul className="divide-y text-sm">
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
          {users.length === 0 && (
            <li className="py-4 text-xs text-gray-400">No activity yet.</li>
          )}
        </ul>
      </div>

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
function StatCard({ label, value }) {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-2xl font-bold text-brand-green mt-1">{value}</p>
    </div>
  );
}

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