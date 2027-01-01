import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const LAST_SEEN_KEY = 'nv_admin_notif_last_seen';

export default function Admin() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [activities, setActivities] = useState([]);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [actionLoading, setActionLoading] = useState('');

  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fileInputRef = useRef(null);
  const notifRef = useRef(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, usersRes, dsRes, actRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/datasets'),
        api.get('/admin/activities'),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data || []);
      setDatasets(dsRes.data?.datasets || []);
      setActivities(actRes.data || []);
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const onDocClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Normalize activities from /admin/activities or stats.recentActivity
  const displayActivities = activities.length
    ? activities.map((a) => ({
        ...a,
        text: a.message || a.text,
        time: a.createdAt || a.time,
      }))
    : (stats?.recentActivity || []).map((a) => ({
        ...a,
        message: a.text || a.message,
        createdAt: a.time || a.createdAt,
      }));

  // Compute unread notifications based on localStorage last-seen timestamp
  useEffect(() => {
    if (!displayActivities.length) {
      setUnreadCount(0);
      return;
    }

    const lastSeen = Number(localStorage.getItem(LAST_SEEN_KEY) || 0);
    const unread = displayActivities.filter(
      (a) => new Date(a.time || a.createdAt).getTime() > lastSeen
    ).length;

    setUnreadCount(unread);
  }, [activities, stats]);

  const markNotificationsRead = () => {
    localStorage.setItem(LAST_SEEN_KEY, String(Date.now()));
    setUnreadCount(0);
  };

  const toggleNotifications = () => {
    setNotifOpen((v) => {
      const next = !v;
      if (next && unreadCount > 0) {
        markNotificationsRead();
      }
      return next;
    });
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user permanently?')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete user');
    }
  };

  const handleDatasetFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setMessage('');
    setActionLoading('upload');
    try {
      const fd = new FormData();
      fd.append('dataset', file);
      const { data } = await api.post('/admin/datasets', fd);
      setMessage(data.message || 'Dataset uploaded successfully.');
      await loadDashboard();
    } catch (err) {
      const errs = err.response?.data?.errors;
      setError(
        err.response?.data?.message +
          (Array.isArray(errs) && errs.length ? `: ${errs.join('; ')}` : '') ||
          'Could not upload dataset'
      );
    } finally {
      setActionLoading('');
      e.target.value = '';
    }
  };

  const handleActivateDataset = async (id) => {
    setError('');
    setMessage('');
    setActionLoading(`ds-act:${id}`);
    try {
      const { data } = await api.post(`/admin/datasets/${id}/activate`);
      setMessage(data.message || 'Dataset activated.');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not activate dataset');
    } finally {
      setActionLoading('');
    }
  };

  const handleDeleteDataset = async (id) => {
    if (!window.confirm('Delete this dataset permanently?')) return;
    setError('');
    setMessage('');
    setActionLoading(`ds-del:${id}`);
    try {
      const { data } = await api.delete(`/admin/datasets/${id}`);
      setMessage(data.message || 'Dataset deleted.');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete dataset');
    } finally {
      setActionLoading('');
    }
  };

  const handleRetrain = async () => {
    setError('');
    setMessage('');
    setActionLoading('retrain');
    try {
      const { data } = await api.post('/admin/retrain');
      setMessage(data.message || 'Models retrained successfully.');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Model retraining failed');
    } finally {
      setActionLoading('');
    }
  };

  const handleActivateModel = async (name) => {
    setError('');
    setMessage('');
    setActionLoading(`activate:${name}`);
    try {
      const { data } = await api.post('/admin/models/activate', { name });
      setMessage(data.message || `${name} activated`);
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not activate model');
    } finally {
      setActionLoading('');
    }
  };

  const formatRelative = (d) => {
    if (!d) return '—';
    const date = new Date(d);
    const diffMins = Math.floor((Date.now() - date.getTime()) / 60000);
    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins} mins ago`;
    const hrs = Math.floor(diffMins / 60);
    if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
    return 'Today';
  };

  const formatShortDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  if (loading) {
    return <div className="p-10 text-sm text-gray-500">Loading dashboard...</div>;
  }

  const modelMetrics = stats?.modelMetrics || [];
  const activeMetric =
    modelMetrics.find((m) => m.active) ||
    modelMetrics.reduce((a, b) => (a.r2 >= b.r2 ? a : b), modelMetrics[0] || null);

  return (
    <div className="min-h-screen bg-[#f4f8f4]">
      {/* TOP NAVBAR */}
      <nav className="bg-white border-b px-4 md:px-8 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded bg-brand-green text-white grid place-items-center text-sm font-bold">
            N
          </span>
          <span className="font-serif text-lg font-bold text-brand-green">
            NivasValue
          </span>
        </div>

        <div className="flex items-center gap-5 md:gap-8 text-xs md:text-sm overflow-x-auto">
          {['Dashboard', 'Users', 'Datasets', 'Models', 'Activity'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-1 whitespace-nowrap transition ${
                activeTab === tab
                  ? 'text-brand-green font-semibold border-b-2 border-brand-green'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 relative">
          {/* WORKING NOTIFICATION BELL */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={toggleNotifications}
              className="relative p-1.5 rounded-full hover:bg-gray-100 transition"
              title="Notifications"
            >
              <span className="text-gray-700 text-lg">🔔</span>

              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold grid place-items-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border rounded-xl shadow-xl z-50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b bg-[#f4f8f4]">
                  <p className="text-sm font-bold text-gray-900">
                    Notifications
                  </p>
                  <span className="text-[11px] text-gray-500">
                    {displayActivities.length} recent
                  </span>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y">
                  {displayActivities.slice(0, 8).map((act, idx) => (
                    <div key={act._id || idx} className="px-4 py-3 hover:bg-gray-50">
                      <p className="text-sm font-medium text-gray-800">
                        {act.text || act.message}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {act.actor ? `${act.actor} · ` : ''}
                        {act.detail ? `${act.detail} · ` : ''}
                        {formatRelative(act.time || act.createdAt)}
                      </p>
                    </div>
                  ))}

                  {displayActivities.length === 0 && (
                    <p className="p-4 text-xs text-gray-400 text-center">
                      No notifications yet.
                    </p>
                  )}
                </div>

                <div className="p-2 border-t bg-gray-50 text-center">
                  <button
                    onClick={() => {
                      setNotifOpen(false);
                      setActiveTab('Activity');
                    }}
                    className="text-xs font-semibold text-brand-green hover:underline"
                  >
                    View All Activity →
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="h-6 w-px bg-gray-200" />

          {/* ADMIN MENU */}
          <div className="relative">
            <button
              onClick={() => setAdminMenuOpen((v) => !v)}
              className="flex items-center gap-2 text-sm"
            >
              <span className="w-8 h-8 rounded-full bg-brand-green text-white font-bold grid place-items-center">
                A
              </span>
              <span className="font-medium text-gray-800 hidden sm:inline">
                Admin ▾
              </span>
            </button>

            {adminMenuOpen && (
              <div className="absolute right-0 mt-2 w-44 bg-white border rounded-lg shadow-lg py-1 text-sm z-40">
                <div className="px-3 py-2 border-b text-xs text-gray-500 truncate">
                  {user?.email || 'admin@nivasvalue.com'}
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 text-red-600 hover:bg-red-50"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* HERO */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#e8f5ee] via-[#eef7f1] to-[#e3f0ea] border-b">
        <img
          src="/house4.webp"
          alt="House"
          className="absolute right-0 top-0 h-full w-1/2 object-cover opacity-25 pointer-events-none"
        />
        <div className="relative max-w-7xl mx-auto px-4 md:px-8 py-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-brand-green text-white grid place-items-center text-2xl shadow">
            ⚙
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-brand-green">
              Admin Dashboard
            </h1>
            <p className="text-sm text-gray-600 mt-0.5">
              Manage users, datasets and application activities.
            </p>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-6">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}
        {message && (
          <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-brand-green text-sm">
            {message}
          </div>
        )}

        {/* DASHBOARD */}
        {stats && activeTab === 'Dashboard' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard
                icon="👥"
                iconColor="text-brand-green"
                value={Number(stats.registeredUsers || 0)}
                label="Registered Users"
              />
              <KpiCard
                icon="📊"
                iconColor="text-brand-green"
                value={Number(stats.predictionsThisMonth || 0)}
                label="Predictions"
              />
              <KpiCard
                icon="🛢"
                iconColor="text-brand-green"
                value={Number(stats.datasetRecords || 0).toLocaleString()}
                label="Dataset Records"
              />
              <KpiCard
                icon="🏆"
                iconColor="text-yellow-600"
                value={stats.bestModelR2 ?? 0}
                label="Best Model R²"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-2xl p-5 md:p-6 shadow-sm border">
                <div className="flex items-start justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-brand-green text-lg">📈</span>
                    <h2 className="font-bold text-gray-900 text-lg">
                      Model Performance
                    </h2>
                  </div>
                  <button
                    onClick={() => setActiveTab('Models')}
                    className="text-xs font-semibold text-brand-green hover:underline"
                  >
                    View Details →
                  </button>
                </div>
                <p className="text-xs text-gray-500 mb-4">
                  Compare trained machine learning models.
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-[#edf7f1] text-gray-700 text-xs uppercase">
                        <th className="text-left py-2.5 px-3 rounded-l-md">Model</th>
                        <th className="text-center py-2.5 px-2">R²</th>
                        <th className="text-center py-2.5 px-2">MAE</th>
                        <th className="text-center py-2.5 px-2">RMSE</th>
                        <th className="text-center py-2.5 px-3 rounded-r-md">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {modelMetrics.map((m) => (
                        <tr key={m.name}>
                          <td className="py-3 px-3 font-medium text-gray-800">
                            {m.name === 'Gradient'
                              ? 'Gradient Boosting'
                              : m.name === 'Linear'
                              ? 'Linear Regression'
                              : m.name}
                          </td>
                          <td className="py-3 px-2 text-center">{m.r2}</td>
                          <td className="py-3 px-2 text-center">{m.maeLakh}</td>
                          <td className="py-3 px-2 text-center">{m.rmseLakh}</td>
                          <td className="py-3 px-3 text-center">
                            {m.active ? (
                              <span className="px-3 py-1 rounded-md bg-green-100 text-green-800 text-xs font-semibold">
                                Active
                              </span>
                            ) : (
                              <button
                                onClick={() => handleActivateModel(m.name)}
                                className="px-3 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold"
                              >
                                Available
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-2xl p-5 md:p-6 shadow-sm border">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-brand-green text-lg">🎯</span>
                  <h2 className="font-bold text-gray-900 text-lg">
                    Prediction Error Analysis
                  </h2>
                </div>
                <p className="text-xs text-gray-500 mb-3">
                  Actual vs predicted property price (₹ Lakh)
                </p>

                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <div className="flex-1 w-full">
                    <ScatterPlot
                      points={stats.predictionsData || []}
                      r2={stats.bestModelR2 || 0.95}
                    />
                  </div>

                  <div className="bg-[#eef8f2] rounded-xl p-4 w-full sm:w-36 flex sm:flex-col justify-around gap-3 text-center sm:text-left">
                    <div>
                      <p className="text-[11px] text-gray-500">📈 MAE</p>
                      <p className="text-xl font-bold text-gray-900 mt-0.5">
                        {activeMetric?.maeLakh ?? '—'}
                      </p>
                    </div>
                    <div className="h-px bg-green-200 my-1" />
                    <div>
                      <p className="text-[11px] text-gray-500">🎯 RMSE</p>
                      <p className="text-xl font-bold text-gray-900 mt-0.5">
                        {activeMetric?.rmseLakh ?? '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-brand-green text-lg">👥</span>
                      <h2 className="font-bold text-gray-900 text-lg">
                        Users Management
                      </h2>
                    </div>
                    <button
                      onClick={() => setActiveTab('Users')}
                      className="px-3 py-1.5 rounded-full bg-brand-green text-white text-xs font-medium whitespace-nowrap hover:bg-brand-lightgreen"
                    >
                      Manage Users →
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    View and manage registered users.
                  </p>
                </div>

                <div className="mt-6 py-6 flex items-center justify-center bg-gradient-to-b from-green-50 to-transparent rounded-xl">
                  <div className="flex items-end gap-2">
                    <div className="w-10 h-10 rounded-full bg-green-200 flex items-center justify-center text-green-800 font-bold">
                      👤
                    </div>
                    <div className="w-14 h-14 rounded-full bg-brand-green text-white flex items-center justify-center text-xl font-bold shadow">
                      👤
                    </div>
                    <div className="w-10 h-10 rounded-full bg-green-200 flex items-center justify-center text-green-800 font-bold">
                      👤
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-brand-green text-lg">🛢</span>
                      <h2 className="font-bold text-gray-900 text-lg">
                        Dataset Management
                      </h2>
                    </div>
                    <button
                      onClick={() => setActiveTab('Datasets')}
                      className="px-3 py-1.5 rounded-full bg-brand-green text-white text-xs font-medium whitespace-nowrap hover:bg-brand-lightgreen"
                    >
                      Manage Datasets →
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Upload and manage property datasets.
                  </p>
                  <p className="text-xs text-gray-600 mt-2">
                    Active: <strong>{stats.activeDataset?.name || 'housing.csv'}</strong>{' '}
                    ({Number(stats.datasetRecords || 0).toLocaleString()} records)
                  </p>
                </div>

                <div className="mt-6 py-6 flex items-center justify-center bg-gradient-to-b from-green-50 to-transparent rounded-xl">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full bg-brand-green text-white grid place-items-center text-2xl shadow">
                      🛢
                    </div>
                    <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white border-2 border-brand-green text-brand-green grid place-items-center text-xs font-bold">
                      ↑
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-brand-green text-lg">⚡</span>
                    <h2 className="font-bold text-gray-900 text-lg">
                      Recent Activity
                    </h2>
                  </div>
                  <button
                    onClick={() => setActiveTab('Activity')}
                    className="px-3 py-1.5 rounded-full bg-brand-green text-white text-xs font-medium whitespace-nowrap hover:bg-brand-lightgreen"
                  >
                    View All →
                  </button>
                </div>
                <p className="text-xs text-gray-500 mb-4">
                  Track latest application activities.
                </p>

                <ul className="space-y-4 relative before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-px before:bg-green-200">
                  {displayActivities.slice(0, 4).map((act, idx) => (
                    <li key={act._id || idx} className="relative pl-5">
                      <span className="absolute left-0 top-1.5 w-3 h-3 rounded-full bg-brand-green border-2 border-white" />
                      <p className="text-sm font-medium text-gray-800 leading-snug">
                        {act.text || act.message}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {act.actor ? `${act.actor} · ` : ''}
                        {formatRelative(act.time || act.createdAt)}
                      </p>
                    </li>
                  ))}
                  {displayActivities.length === 0 && (
                    <li className="text-xs text-gray-400">No activity yet.</li>
                  )}
                </ul>
              </div>
            </div>
          </>
        )}

        {activeTab === 'Users' && (
          <UsersView users={users} onDelete={handleDeleteUser} formatDate={formatShortDate} />
        )}

        {activeTab === 'Datasets' && (
          <DatasetsView
            stats={stats}
            datasets={datasets}
            fileInputRef={fileInputRef}
            actionLoading={actionLoading}
            onFileChange={handleDatasetFile}
            onRetrain={handleRetrain}
            onActivate={handleActivateDataset}
            onDelete={handleDeleteDataset}
            formatDate={formatShortDate}
          />
        )}

        {activeTab === 'Models' && (
          <ModelsView
            stats={stats}
            modelMetrics={modelMetrics}
            actionLoading={actionLoading}
            onActivate={handleActivateModel}
            onRetrain={handleRetrain}
          />
        )}

        {activeTab === 'Activity' && (
          <ActivityView activities={displayActivities} formatRelative={formatRelative} />
        )}
      </main>
    </div>
  );
}

function KpiCard({ icon, iconColor, value, label }) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className={`text-3xl ${iconColor}`}>{icon}</span>
        <div>
          <p className="text-2xl font-extrabold text-gray-900 leading-tight">
            {value}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">{label}</p>
        </div>
      </div>

      <svg width="70" height="32" viewBox="0 0 70 32" fill="none">
        <path
          d="M2 26 L14 20 L24 23 L36 12 L48 16 L60 6 L68 4"
          stroke="#16a34a"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.7"
        />
        <path
          d="M2 26 L14 20 L24 23 L36 12 L48 16 L60 6 L68 4 L68 32 L2 32 Z"
          fill="#16a34a"
          opacity="0.08"
        />
      </svg>
    </div>
  );
}

function ScatterPlot({ points, r2 }) {
  const data =
    points && points.length > 0
      ? points
      : Array.from({ length: 45 }, (_, i) => {
          const actual = 10 + (i * 130) / 45;
          const noise = (((i * 37) % 19) - 9) * (1 - r2) * 8;
          const predicted = Math.max(5, Math.min(145, actual + noise));
          return {
            actual: Number(actual.toFixed(1)),
            predicted: Number(predicted.toFixed(1)),
          };
        });

  const maxVal = Math.max(
    150,
    ...data.map((d) => Math.max(Number(d.actual) || 0, Number(d.predicted) || 0))
  );

  const W = 300;
  const H = 210;
  const padL = 36;
  const padB = 28;
  const padT = 10;
  const padR = 10;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const scaleX = (v) => padL + (v / maxVal) * plotW;
  const scaleY = (v) => padT + plotH - (v / maxVal) * plotH;
  const ticks = [0, 50, 100, 150];

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={scaleY(t)} y2={scaleY(t)} stroke="#e5e7eb" />
            <line x1={scaleX(t)} x2={scaleX(t)} y1={padT} y2={H - padB} stroke="#e5e7eb" />
            <text x={padL - 6} y={scaleY(t) + 3} textAnchor="end" fontSize="8" fill="#6b7280">
              {t}
            </text>
            <text x={scaleX(t)} y={H - padB + 12} textAnchor="middle" fontSize="8" fill="#6b7280">
              {t}
            </text>
          </g>
        ))}

        <line x1={padL} x2={padL} y1={padT} y2={H - padB} stroke="#9ca3af" strokeWidth="1.5" />
        <line x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} stroke="#9ca3af" strokeWidth="1.5" />

        <line
          x1={scaleX(0)}
          y1={scaleY(0)}
          x2={scaleX(maxVal)}
          y2={scaleY(maxVal)}
          stroke="#15803d"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />

        {data.map((d, i) => (
          <circle
            key={i}
            cx={scaleX(Number(d.actual) || 0)}
            cy={scaleY(Number(d.predicted) || 0)}
            r="2.6"
            fill="#16a34a"
            opacity="0.8"
          />
        ))}

        <text x={padL + plotW / 2} y={H - 3} textAnchor="middle" fontSize="9" fill="#374151">
          Actual Price (₹ Lakh)
        </text>
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          fontSize="9"
          fill="#374151"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
        >
          Predicted Price (₹ Lakh)
        </text>
      </svg>
    </div>
  );
}

function UsersView({ users, onDelete, formatDate }) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border">
      <h2 className="font-serif text-lg font-bold text-gray-900 mb-4">
        All registered users ({users.length})
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-gray-500 uppercase border-b bg-[#edf7f1]">
            <tr>
              <th className="text-left py-2 px-3">Name</th>
              <th className="text-left py-2 px-3">Email</th>
              <th className="text-left py-2 px-3">Role</th>
              <th className="text-left py-2 px-3">Joined</th>
              <th className="text-right py-2 px-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((u) => (
              <tr key={u._id || u.id}>
                <td className="py-3 px-3 font-medium text-gray-800">{u.name || '—'}</td>
                <td className="py-3 px-3 text-gray-600">{u.email}</td>
                <td className="py-3 px-3 capitalize">{u.role || 'user'}</td>
                <td className="py-3 px-3 text-gray-500">{formatDate(u.createdAt)}</td>
                <td className="py-3 px-3 text-right">
                  <button
                    onClick={() => onDelete(u._id || u.id)}
                    className="text-red-600 hover:underline text-xs font-semibold"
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

function DatasetsView({
  stats,
  datasets,
  fileInputRef,
  actionLoading,
  onFileChange,
  onRetrain,
  onActivate,
  onDelete,
  formatDate,
}) {
  const prep = stats?.preprocessing || {};

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-serif text-lg font-bold text-gray-900">
              Dataset Management
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Upload, validate, activate, delete and retrain using property datasets.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={onFileChange}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={actionLoading === 'upload'}
              className="px-4 py-2 bg-brand-green hover:bg-brand-lightgreen text-white rounded-lg text-xs md:text-sm font-medium transition disabled:opacity-60"
            >
              {actionLoading === 'upload' ? 'Uploading...' : '+ Upload new CSV dataset'}
            </button>
            <button
              onClick={onRetrain}
              disabled={actionLoading === 'retrain'}
              className="px-4 py-2 border border-gray-300 hover:bg-gray-50 rounded-lg text-xs md:text-sm font-medium text-gray-700 transition disabled:opacity-60"
            >
              {actionLoading === 'retrain' ? 'Retraining ML models...' : 'Retrain ML models'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-gray-500 uppercase border-b bg-[#edf7f1]">
              <tr>
                <th className="text-left py-2.5 px-3">Dataset</th>
                <th className="text-right py-2.5 px-3">Total Records</th>
                <th className="text-left py-2.5 px-3">Upload Date</th>
                <th className="text-center py-2.5 px-3">Status</th>
                <th className="text-right py-2.5 px-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {datasets.map((ds) => (
                <tr key={ds._id}>
                  <td className="py-3 px-3 font-medium text-gray-800">
                    🛢 {ds.name}
                  </td>
                  <td className="py-3 px-3 text-right">
                    {Number(ds.records || 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-gray-500">
                    {formatDate(ds.uploadedAt || ds.createdAt)}
                  </td>
                  <td className="py-3 px-3 text-center">
                    {ds.active ? (
                      <span className="px-2.5 py-1 rounded-md bg-green-100 text-green-800 text-xs font-semibold">
                        Active / Available
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold">
                        Available
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-3">
                      {!ds.active && (
                        <button
                          onClick={() => onActivate(ds._id)}
                          disabled={actionLoading === `ds-act:${ds._id}`}
                          className="text-xs font-semibold text-brand-green hover:underline disabled:opacity-60"
                        >
                          {actionLoading === `ds-act:${ds._id}` ? 'Activating...' : 'Activate'}
                        </button>
                      )}
                      <button
                        onClick={() => onDelete(ds._id)}
                        disabled={actionLoading === `ds-del:${ds._id}`}
                        className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-60"
                      >
                        {actionLoading === `ds-del:${ds._id}` ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {datasets.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-xs text-gray-400">
                    No datasets found. Upload a CSV dataset above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="text-[11px] text-gray-400 mt-3">
          Required CSV columns: city, locality, property_type, area, bedrooms, bathrooms, floors, age,
          furnishing, parking, amenities_count, price.
        </p>
      </div>

      {prep && Object.keys(prep).length > 0 && (
        <div className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border max-w-4xl">
          <h3 className="font-semibold text-gray-900 mb-3">
            Latest preprocessing report
          </h3>
          <ul className="text-sm space-y-2 bg-[#eef8f2] rounded-lg p-4">
            <li className="flex justify-between">
              <span>Initial rows</span>
              <span className="font-medium text-gray-800">
                {Number(prep.initialRows || 0).toLocaleString()}
              </span>
            </li>
            <li className="flex justify-between">
              <span>Final rows after cleaning</span>
              <span className="font-medium text-brand-green">
                {Number(prep.finalRows || 0).toLocaleString()}
              </span>
            </li>
            <li className="flex justify-between">
              <span>Duplicate records removed</span>
              <span className="font-medium text-brand-green">
                {Number(prep.duplicatesRemoved || 0)}
              </span>
            </li>
            <li className="flex justify-between">
              <span>Missing values filled</span>
              <span className="font-medium text-brand-green">
                {Number(prep.missingFilled || 0)}
              </span>
            </li>
            <li className="flex justify-between">
              <span>Outliers flagged / removed</span>
              <span className="font-medium text-orange-600">
                {Number(prep.outliersFlagged || 0)}
              </span>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

function ModelsView({ stats, modelMetrics, actionLoading, onActivate, onRetrain }) {
  const bestModel = modelMetrics.length
    ? modelMetrics.reduce((a, b) => (a.r2 >= b.r2 ? a : b))
    : null;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 shadow-sm border">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <h2 className="font-serif text-lg font-bold text-gray-900">
            Trained models
          </h2>
          <button
            onClick={onRetrain}
            disabled={actionLoading === 'retrain'}
            className="px-3 py-1.5 border rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            {actionLoading === 'retrain' ? 'Retraining...' : 'Retrain models'}
          </button>
        </div>

        <p className="text-xs text-gray-500 mb-4">
          Real test-set evaluation metrics read from ml/models/metrics.json.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-gray-500 uppercase border-b bg-[#edf7f1]">
              <tr>
                <th className="text-left py-2 px-3">Algorithm</th>
                <th className="text-left py-2 px-3">File</th>
                <th className="text-right py-2 px-3">R²</th>
                <th className="text-right py-2 px-3">MAE (₹ L)</th>
                <th className="text-right py-2 px-3">RMSE (₹ L)</th>
                <th className="text-right py-2 px-3">Status / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {modelMetrics.map((m) => {
                const isBest = bestModel && m.name === bestModel.name;
                const isActivating = actionLoading === `activate:${m.name}`;
                return (
                  <tr key={m.name}>
                    <td className="py-3 px-3 font-medium text-gray-800">
                      {m.name}
                      {isBest && (
                        <span className="ml-2 text-[10px] uppercase text-orange-600 font-semibold">
                          Best
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs text-gray-500">{m.file}</td>
                    <td className="py-3 px-3 text-right">{m.r2}</td>
                    <td className="py-3 px-3 text-right">{m.maeLakh}</td>
                    <td className="py-3 px-3 text-right">{m.rmseLakh}</td>
                    <td className="py-3 px-3 text-right">
                      {m.active ? (
                        <span className="px-2.5 py-1 rounded-md bg-green-100 text-green-800 text-xs font-semibold">
                          Active
                        </span>
                      ) : (
                        <button
                          onClick={() => onActivate(m.name)}
                          disabled={isActivating}
                          className="text-xs font-semibold text-blue-700 hover:underline disabled:opacity-60"
                        >
                          {isActivating ? 'Activating...' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-5 shadow-sm border max-w-2xl">
        <h3 className="font-semibold text-gray-900 mb-2">Active model</h3>
        <p className="text-sm text-gray-600">
          <strong>{modelMetrics.find((m) => m.active)?.name || bestModel?.name || 'Gradient'}</strong>{' '}
          is served through Flask at{' '}
          <code className="text-gray-800">http://localhost:8000/predict</code>.
        </p>
        <p className="text-xs text-gray-400 mt-2">
          Best R²: {stats?.bestModelR2 ?? '—'}
        </p>
      </div>
    </div>
  );
}

function ActivityView({ activities, formatRelative }) {
  const iconFor = (type) => {
    if (type === 'user_registered') return '👤';
    if (type === 'user_login') return '🔑';
    if (type === 'prediction_created') return '📊';
    if (type === 'dataset_uploaded') return '🛢';
    if (type === 'dataset_deleted') return '🗑';
    if (type === 'dataset_activated') return '✅';
    if (type === 'model_trained') return '🤖';
    if (type === 'model_activated') return '🏆';
    return '⚡';
  };

  return (
    <div className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border">
      <h2 className="font-serif text-lg font-bold text-gray-900 mb-1">
        Application Activity Log
      </h2>
      <p className="text-xs text-gray-500 mb-5">
        Real events recorded from user registrations, logins, predictions, dataset uploads and model training.
      </p>

      <ul className="space-y-4 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-green-200">
        {activities.map((act, idx) => (
          <li key={act._id || idx} className="relative pl-7">
            <span className="absolute left-0 top-1 w-4 h-4 rounded-full bg-green-50 border border-brand-green text-[9px] grid place-items-center">
              {iconFor(act.type)}
            </span>
            <p className="text-sm font-medium text-gray-800">
              {act.message || act.text}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              {act.actor ? `${act.actor} · ` : ''}
              {act.detail ? `${act.detail} · ` : ''}
              {formatRelative(act.createdAt || act.time)}
            </p>
          </li>
        ))}
        {activities.length === 0 && (
          <li className="text-xs text-gray-400">No activities recorded yet.</li>
        )}
      </ul>
    </div>
  );
}