import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function Compare() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const preselectId = location.state?.preselectId;

  const [history, setHistory] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get('/estimate/history')
      .then((r) => {
        const list = r.data || [];
        setHistory(list);

        if (list.length > 0) {
          if (preselectId && list.some((e) => e._id === preselectId)) {
            const others = list
              .filter((e) => e._id !== preselectId)
              .slice(0, 2)
              .map((e) => e._id);
            setSelectedIds([preselectId, ...others]);
          } else {
            setSelectedIds(list.slice(0, 3).map((e) => e._id));
          }
        }
      })
      .catch((e) =>
        setError(e.response?.data?.message || 'Failed to load estimates')
      )
      .finally(() => setLoading(false));
  }, [preselectId]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev; // max 3
      return [...prev, id];
    });
  };

  const selected = selectedIds
    .map((id) => history.find((e) => e._id === id))
    .filter(Boolean);

  const priceL = (n) => `₹${(Number(n) / 100000).toFixed(1)} L`;

  const perSqFt = (e) => {
    const area = Number(e.area);
    const price = Number(e.estimatedPrice);
    if (!area || !price) return '—';
    return `₹${Math.round(price / area).toLocaleString()}`;
  };

  const scrollToTable = () => {
    document.getElementById('comparison-table')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="min-h-screen bg-[#f8faf9] text-black font-serif">
      {/* Standard Navbar */}
      <header className="bg-white border-b px-4 md:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded bg-brand-green text-white grid place-items-center font-bold">
            N
          </span>
          <span className="font-serif text-lg font-semibold text-black">
            NivasValue
          </span>
        </div>

        <nav className="flex items-center gap-4 md:gap-8 text-xs md:text-sm overflow-x-auto">
          <Link to="/estimate" className="text-black hover:text-black whitespace-nowrap">
            Estimate
          </Link>
          <button className="text-black font-medium border-b-2 border-black pb-0.5 whitespace-nowrap">
            Compare
          </button>
          <Link to="/history" className="text-black hover:text-black whitespace-nowrap">
            History
          </Link>
          <Link to="/profile" className="text-black hover:text-black whitespace-nowrap">
            Profile
          </Link>
        </nav>

        <div className="flex items-center gap-3 md:gap-4 text-xs md:text-sm">
          <span className="text-black">
            User · {user?.name?.toLowerCase() || 'user'}
          </span>
          <button
            onClick={handleLogout}
            className="text-black hover:text-black whitespace-nowrap"
          >
            Log out
          </button>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-5xl mx-auto px-4 md:px-6 py-8 md:py-10">
        {/* Heading */}
        <h1 className="text-2xl md:text-3xl font-bold text-black">
          Compare Your Properties
        </h1>
        <p className="text-sm text-black mt-1 mb-6">
          Compare your saved estimates and make better property decisions.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-black text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-black">Loading saved properties...</p>
        ) : history.length === 0 ? (
          <div className="bg-white rounded-xl border p-8 text-center text-sm text-black">
            No saved predictions yet.{' '}
            <Link to="/estimate" className="text-black underline font-medium">
              Create an estimate first
            </Link>
          </div>
        ) : (
          <>
            {/* Property Comparison Card */}
            <div
              id="comparison-table"
              className="bg-white rounded-2xl border shadow-sm p-5 md:p-6 mb-6"
            >
              <h2 className="text-base md:text-lg font-bold text-black mb-4">
                Property Comparison
              </h2>

              {selected.length === 0 ? (
                <p className="text-sm text-black py-4">
                  Select properties from below to compare.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-[#f6f9f8] border-b">
                        <th className="text-left py-3 px-4 font-semibold text-black w-36">
                          Details
                        </th>
                        {selected.map((e, i) => (
                          <th
                            key={e._id}
                            className="text-left py-3 px-4 font-semibold text-black"
                          >
                            <div>Home {String.fromCharCode(65 + i)}</div>
                            <div className="text-xs font-normal text-black mt-0.5">
                              {e.bedrooms} BHK · {e.locality}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y text-black">
                      <tr>
                        <td className="py-3.5 px-4 text-black">Locality</td>
                        {selected.map((e) => (
                          <td key={e._id} className="py-3.5 px-4 font-medium">
                            {e.locality}
                            {e.city ? `, ${e.city}` : ''}
                          </td>
                        ))}
                      </tr>

                      <tr>
                        <td className="py-3.5 px-4 text-black">Area (sq ft)</td>
                        {selected.map((e) => (
                          <td key={e._id} className="py-3.5 px-4">
                            {Number(e.area).toLocaleString()}
                          </td>
                        ))}
                      </tr>

                      <tr>
                        <td className="py-3.5 px-4 text-black">Bed / Bath</td>
                        {selected.map((e) => (
                          <td key={e._id} className="py-3.5 px-4">
                            {e.bedrooms} / {e.bathrooms}
                          </td>
                        ))}
                      </tr>

                      <tr>
                        <td className="py-3.5 px-4 text-black">Parking</td>
                        {selected.map((e) => (
                          <td key={e._id} className="py-3.5 px-4">
                            {e.parking || '—'}
                          </td>
                        ))}
                      </tr>

                      {/* Highlighted Estimate Row */}
                      <tr className="bg-[#eef7f5] border-y border-[#d5ebe6]">
                        <td className="py-3.5 px-4 font-semibold text-black">
                          Estimate
                        </td>
                        {selected.map((e) => (
                          <td
                            key={e._id}
                            className="py-3.5 px-4 font-bold text-black"
                          >
                            {priceL(e.estimatedPrice)}
                          </td>
                        ))}
                      </tr>

                      <tr>
                        <td className="py-3.5 px-4 text-black">Per sq ft</td>
                        {selected.map((e) => (
                          <td key={e._id} className="py-3.5 px-4 text-black">
                            {perSqFt(e)}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Selection Cards Area */}
            <div>
              <p className="text-sm text-black mb-3">
                Select up to 3 properties to compare.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {history.map((item) => {
                  const isSelected = selectedIds.includes(item._id);
                  return (
                    <div
                      key={item._id}
                      onClick={() => toggleSelect(item._id)}
                      className={`bg-white rounded-xl border p-3.5 flex items-center justify-between gap-3 cursor-pointer transition ${
                        isSelected
                          ? 'border-[#9fd6ca] ring-1 ring-[#1b7f6b]/30 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Property thumbnail */}
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                          <img
                            src="/house4.webp"
                            alt="Property"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-black truncate">
                            {item.bedrooms} BHK · {item.locality}
                          </p>
                          <p className="text-xs text-black truncate mt-0.5">
                            {item.city} • {Number(item.area).toLocaleString()} sq ft
                          </p>
                        </div>
                      </div>

                      {/* Selected badge / Add button */}
                      {isSelected ? (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e8f5f2] text-black text-[11px] font-semibold">
                          ✓ Selected
                        </span>
                      ) : (
                        <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full bg-gray-100 text-black text-[11px] font-medium">
                          + Select
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Compare button */}
              <div className="flex justify-center mt-7">
                <button
                  type="button"
                  onClick={scrollToTable}
                  disabled={selected.length < 2}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1b8a76] hover:bg-[#157060] text-white text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>⇄</span>
                  Compare Selected Properties
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}