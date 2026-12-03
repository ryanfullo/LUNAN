import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Search, Trash2, Users, MapPin, Clock, Download } from 'lucide-react'; // NEW: Download
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import { exportCsv, formatDateTime } from '../utils/exportCSV'; // NEW

const LEVELS = ['Empty', 'Okay', 'Busy', 'Packed'];

const levelStyles = {
  Empty: { dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  Okay: { dot: 'bg-lime-500', pill: 'bg-lime-50 text-lime-700 ring-lime-200' },
  Busy: { dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700 ring-amber-200' },
  Packed: { dot: 'bg-red-500', pill: 'bg-red-50 text-red-700 ring-red-200' },
};

const input =
  'w-full rounded-full bg-white px-5 py-3 text-sm ring-1 ring-sand outline-none placeholder:text-latte/70 focus:ring-moss';

const timeAgo = (dateString) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(dateString).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

const formatDate = (dateString) =>
  new Date(dateString).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

function AdminCrowdReports() {
  const user = JSON.parse(localStorage.getItem('user'));

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [placeFilter, setPlaceFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadReports = () => {
    API.get('/admin/crowd-reports')
      .then((res) => setReports(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load crowd reports.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReports();
  }, []);

  // Unique places for the filter dropdown
  const places = useMemo(() => {
    const map = new Map();
    reports.forEach((r) => map.set(r.place_id, r.place_name));
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [reports]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (placeFilter && String(r.place_id) !== placeFilter) return false;
      if (levelFilter && r.level !== levelFilter) return false;
      if (q && !r.username.toLowerCase().includes(q) && !r.place_name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [reports, search, placeFilter, levelFilter]);

  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" />;
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this crowd report?')) return;
    setError('');
    setMessage('');
    try {
      await API.delete(`/admin/crowd-reports/${id}`);
      setMessage('Crowd report removed.');
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not remove the report.');
    }
  };

  const clearFilters = () => {
    setSearch('');
    setPlaceFilter('');
    setLevelFilter('');
  };

  // NEW: ine-export ang kung ano ang nasa screen (kasama ang filters)
  const handleExport = () => {
    exportCsv(
      'crowd-reports',
      [
        { header: 'Place', value: (r) => r.place_name },
        { header: 'Level', value: (r) => r.level },
        { header: 'Reported by', value: (r) => r.username },
        { header: 'Reported at', value: (r) => formatDateTime(r.created_at) },
      ],
      filtered
    );
  };

  const hasFilters = search || placeFilter || levelFilter;

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto w-full max-w-[90rem] px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="font-display text-4xl font-bold text-espresso">Crowd reports</h1>
        <p className="mb-6 mt-1 text-latte">
          Every crowd report submitted by users. Remove suspicious ones so the crowd status and best
          time to visit stay accurate.
        </p>

        {/* One big card: filters + report cards */}
        <section className="overflow-hidden rounded-[2rem] bg-white/90 shadow-md ring-1 ring-sand backdrop-blur">
          {/* Toolbar (NEW: dagdag na column para sa Export) */}
          <div className="grid gap-3 p-4 sm:p-6 md:grid-cols-[1.4fr_1fr_1fr_auto_auto]">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-latte"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by user or place"
                className={`${input} pl-11`}
              />
            </div>

            <select value={placeFilter} onChange={(e) => setPlaceFilter(e.target.value)} className={input}>
              <option value="">All places</option>
              {places.map(([id, name]) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>

            <select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} className={input}>
              <option value="">All levels</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="rounded-full px-5 py-3 text-sm text-latte ring-1 ring-sand transition hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
            >
              Clear
            </button>

            {/* NEW: Export button */}
            <button
              type="button"
              onClick={handleExport}
              disabled={filtered.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-moss px-5 py-3 text-sm font-semibold text-white transition hover:bg-moss-dark disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={16} /> Export CSV
            </button>
          </div>

          <div className="border-t border-sand" />

          {/* List area */}
          <div className="bg-sand/20 p-4 sm:p-6">
            {(message || error) && (
              <div className="mb-4 space-y-2">
                {message && (
                  <p className="rounded-2xl bg-moss/10 px-4 py-3 text-sm text-moss-dark ring-1 ring-moss/30">
                    {message}
                  </p>
                )}
                {error && (
                  <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">
                    {error}
                  </p>
                )}
              </div>
            )}

            {loading ? (
              <p className="p-8 text-center text-latte">Loading...</p>
            ) : filtered.length === 0 ? (
              <p className="p-8 text-center text-latte">
                {reports.length === 0 ? 'No crowd reports yet.' : 'No reports match your filters.'}
              </p>
            ) : (
              <>
                <p className="mb-3 flex items-center gap-2 text-sm text-latte">
                  <Users size={15} /> Showing {filtered.length} of {reports.length} report
                  {reports.length === 1 ? '' : 's'}
                </p>

                {/* Column labels (desktop only) */}
                <div className="hidden grid-cols-[1.4fr_1fr_1.2fr_auto] gap-4 px-6 pb-2 text-xs font-semibold uppercase tracking-wide text-latte md:grid">
                  <span>Place</span>
                  <span>Level</span>
                  <span>Reported by</span>
                  <span className="w-24 text-right">Action</span>
                </div>

                <ul className="space-y-3">
                  {filtered.map((r) => {
                    const style = levelStyles[r.level] || levelStyles.Okay;
                    return (
                      <li
                        key={r.id}
                        className="grid items-center gap-3 rounded-3xl bg-white px-6 py-4 shadow-sm ring-1 ring-sand md:grid-cols-[1.4fr_1fr_1.2fr_auto] md:gap-4"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <MapPin size={15} className="shrink-0 text-moss" />
                          <span className="truncate font-display text-lg font-semibold text-espresso">
                            {r.place_name}
                          </span>
                        </div>

                        <div>
                          <span
                            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ring-1 ${style.pill}`}
                          >
                            <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                            {r.level}
                          </span>
                        </div>

                        <div className="min-w-0 text-sm">
                          <p className="truncate font-medium text-espresso">{r.username}</p>
                          <p
                            className="flex items-center gap-1 text-xs text-latte"
                            title={formatDate(r.created_at)}
                          >
                            <Clock size={12} /> {timeAgo(r.created_at)} · {formatDate(r.created_at)}
                          </p>
                        </div>

                        <div className="md:w-24 md:text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(r.id)}
                            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-red-600 ring-1 ring-red-200 transition hover:bg-red-50"
                          >
                            <Trash2 size={14} /> Remove
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminCrowdReports;