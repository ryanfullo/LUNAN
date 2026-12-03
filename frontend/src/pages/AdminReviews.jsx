import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Search, Trash2, X, MapPin, Download } from 'lucide-react'; // NEW: Download
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import { exportCsv, formatDateTime } from '../utils/exportCSV'; // NEW

const timeAgo = (dateString) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(dateString).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

function AdminReviews() {
  const user = JSON.parse(localStorage.getItem('user'));

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [placeId, setPlaceId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    API.get('/admin/reviews/all')
      .then((res) => setReviews(res.data))
      .catch(() => setError('Could not load reviews.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  // One entry per place, for the filter dropdown
  const places = useMemo(() => {
    const map = new Map();
    reviews.forEach((r) => map.set(r.place_id, r.place_name));
    return [...map.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [reviews]);

  // Only admins can open this page
  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" />;
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    setError('');
    setMessage('');
    try {
      await API.delete(`/reviews/${id}`);
      setMessage('Review deleted.');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete review.');
    }
  };

  const q = search.trim().toLowerCase();
  const shown = reviews.filter((r) => {
    if (placeId && String(r.place_id) !== placeId) return false;
    if (!q) return true;
    return (
      r.body.toLowerCase().includes(q) ||
      r.username.toLowerCase().includes(q) ||
      r.place_name.toLowerCase().includes(q)
    );
  });

  const hasFilters = search || placeId;

  // NEW: ine-export ang nasa screen (kasama ang search at place filter)
  const handleExport = () => {
    exportCsv(
      'reviews',
      [
        { header: 'User', value: (r) => r.username },
        { header: 'Café', value: (r) => r.place_name },
        { header: 'Review', value: (r) => r.body },
        { header: 'Date', value: (r) => formatDateTime(r.created_at) },
      ],
      shown
    );
  };

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="font-display text-4xl font-bold text-espresso">Review management</h1>
        <p className="mb-6 mt-1 text-latte">
          Remove inappropriate or spam reviews. {reviews.length} review{reviews.length === 1 ? '' : 's'} in total.
        </p>

        {/* Card: search, filter, and reviews */}
        <section className="rounded-[2rem] bg-white/80 p-7 shadow-sm ring-1 ring-sand backdrop-blur sm:p-10">
          {/* Search and filter */}
          <div className="mb-6 flex flex-col gap-3 sm:flex-row">
            <div className="flex flex-1 items-center gap-2.5 rounded-full bg-white px-5 py-3 ring-1 ring-sand focus-within:ring-moss">
              <Search size={20} className="shrink-0 text-latte" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by user, place, or review text..."
                className="w-full bg-transparent text-base outline-none placeholder:text-latte/70"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="shrink-0 text-latte hover:text-espresso"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <select
              value={placeId}
              onChange={(e) => setPlaceId(e.target.value)}
              className="rounded-full bg-white px-5 py-3 text-base ring-1 ring-sand outline-none focus:ring-moss sm:w-60"
            >
              <option value="">All places</option>
              {places.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                </option>
              ))}
            </select>

            {/* NEW: Export button */}
            <button
              type="button"
              onClick={handleExport}
              disabled={shown.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-moss px-5 py-3 text-base font-semibold text-white transition hover:bg-moss-dark disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={18} /> Export CSV
            </button>
          </div>

          {message && (
            <p className="mb-5 rounded-2xl bg-moss/10 px-5 py-3.5 text-base text-moss-dark ring-1 ring-moss/30">
              {message}
            </p>
          )}
          {error && (
            <p className="mb-5 rounded-2xl bg-red-50 px-5 py-3.5 text-base text-red-600 ring-1 ring-red-100">
              {error}
            </p>
          )}

          {loading ? (
            <p className="text-base text-latte">Loading...</p>
          ) : (
            <>
              <p className="mb-4 text-base text-latte">
                Showing {shown.length} of {reviews.length}
                {hasFilters && (
                  <button
                    onClick={() => {
                      setSearch('');
                      setPlaceId('');
                    }}
                    className="ml-3 font-medium text-moss hover:underline"
                  >
                    Clear filters
                  </button>
                )}
              </p>

              <div className="space-y-4">
                {shown.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start gap-4 rounded-3xl bg-white p-6 ring-1 ring-sand"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-moss text-lg font-semibold text-white">
                      {r.username.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <p className="text-lg font-semibold text-espresso">{r.username}</p>
                        <p className="text-sm text-latte">{timeAgo(r.created_at)}</p>
                      </div>

                      <Link
                        to={`/places/${r.place_id}`}
                        className="mt-0.5 inline-flex items-center gap-1.5 text-base font-medium text-moss hover:underline"
                      >
                        <MapPin size={15} /> {r.place_name}
                      </Link>

                      <p className="mt-2 break-words text-base text-espresso/80">{r.body}</p>
                    </div>

                    <button
                      onClick={() => handleDelete(r.id)}
                      className="flex shrink-0 items-center gap-1.5 rounded-full px-5 py-2.5 text-base font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50"
                    >
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                ))}

                {shown.length === 0 && (
                  <p className="rounded-3xl bg-white p-10 text-center text-base text-latte ring-1 ring-sand">
                    {reviews.length === 0 ? 'No reviews yet.' : 'No reviews match your search.'}
                  </p>
                )}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminReviews;