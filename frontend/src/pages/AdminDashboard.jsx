import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Users,
  MapPin,
  MessageSquare,
  Star,
  Activity,
  ClipboardList,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';

const CARDS = [
  { key: 'users', label: 'Users', icon: Users },
  { key: 'places', label: 'Cafés', icon: MapPin },
  { key: 'reviews', label: 'Reviews', icon: MessageSquare },
  { key: 'ratings', label: 'Ratings', icon: Star },
  { key: 'checkins', label: 'Crowd reports', icon: Activity },
];

const QUICK_LINKS = [
  { to: '/admin/places', label: 'Manage places' },
  { to: '/admin/submissions', label: 'Café submissions' },
  { to: '/admin/crowd-reports', label: 'Crowd reports' },
  { to: '/admin/reviews', label: 'Review management' },
  { to: '/admin/users', label: 'User management' },
];

function AdminDashboard() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadStats = () => {
    API.get('/admin/stats')
      .then((res) => setStats(res.data))
      .catch(() => setError('Could not load stats.'));
  };

  const loadReviews = () => {
    API.get('/admin/reviews').then((res) => setReviews(res.data));
  };

  const loadPending = () => {
    API.get('/submissions')
      .then((res) => setPending(res.data.filter((s) => s.status === 'pending').length))
      .catch(() => {});
  };

  useEffect(() => {
    loadStats();
    loadReviews();
    loadPending();
  }, []);

  const handleDeleteReview = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    setMessage('');
    try {
      await API.delete(`/reviews/${id}`);
      setMessage('Review deleted.');
      loadReviews();
      loadStats();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not delete review.');
    }
  };

  // Only admins can open this page
  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" />;
  }

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="font-display text-4xl font-bold text-espresso">Admin dashboard</h1>
        <p className="mb-6 mt-1 text-latte">A quick look at how Lunan is doing.</p>

        {error && <p className="mb-4 text-red-600">{error}</p>}
        {!stats && !error && <p className="text-latte">Loading...</p>}

        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {CARDS.map((c) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.key}
                  className="rounded-3xl bg-white/80 p-5 shadow-sm ring-1 ring-sand backdrop-blur"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-moss/15 text-moss">
                    <Icon size={20} />
                  </span>
                  <p className="mt-3 text-sm text-latte">{c.label}</p>
                  <p className="font-display text-4xl font-bold text-moss-dark">{stats[c.key]}</p>
                </div>
              );
            })}
          </div>
        )}

                {/* Submissions banner */}
        <Link
          to="/admin/submissions"
          className="group mt-6 flex flex-col gap-4 rounded-3xl bg-moss/15 p-5 ring-1 ring-moss/30 backdrop-blur transition hover:bg-moss/25 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-moss text-white">
              <ClipboardList size={22} />
            </span>
            <div className="min-w-0">
              <p className="font-display text-xl font-bold text-espresso sm:text-2xl">Café submissions</p>
              <p className="text-sm text-latte">
                {pending > 0
                  ? `${pending} suggested ${pending === 1 ? 'café is' : 'cafés are'} waiting for review.`
                  : 'No cafés waiting for review.'}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
            <span
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
                pending > 0 ? 'bg-amber-100 text-amber-800' : 'bg-white/80 text-latte'
              }`}
            >
              {pending} pending
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-moss text-white transition group-hover:bg-moss-dark">
              <ArrowRight size={16} />
            </span>
          </div>
        </Link>

        {/* Recent reviews */}
        <section className="mt-8 rounded-[2rem] bg-white/80 p-6 shadow-sm ring-1 ring-sand backdrop-blur md:p-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-espresso">Recent reviews</h2>
            <Link to="/admin/reviews" className="text-sm font-medium text-moss hover:underline">
              View all →
            </Link>
          </div>

          {message && (
            <p className="mb-4 rounded-2xl bg-moss/10 px-4 py-3 text-sm text-moss-dark ring-1 ring-moss/30">
              {message}
            </p>
          )}
          {reviews.length === 0 && <p className="text-latte">No reviews yet.</p>}

          <div className="space-y-3">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="flex items-start justify-between gap-4 rounded-2xl bg-white p-4 ring-1 ring-sand"
              >
                <div className="min-w-0">
                  <p className="text-sm">
                    <span className="font-semibold text-espresso">{r.username}</span>{' '}
                    <span className="text-latte">on</span>{' '}
                    <Link
                      to={`/places/${r.place_id}`}
                      className="font-medium text-moss hover:underline"
                    >
                      {r.place_name}
                    </Link>
                  </p>
                  <p className="mt-1 text-sm text-latte">{r.body}</p>
                </div>
                <button
                  onClick={() => handleDeleteReview(r.id)}
                  className="flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50"
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Quick links: round buttons with an arrow */}
        <div className="mt-8 flex flex-wrap gap-3">
          {QUICK_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="group inline-flex items-center gap-3 rounded-full bg-white/80 py-1.5 pl-5 pr-1.5 text-sm font-medium text-espresso shadow-sm ring-1 ring-sand backdrop-blur transition hover:bg-white hover:ring-moss"
            >
              {l.label}
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-moss text-white transition group-hover:bg-moss-dark">
                <ArrowRight size={15} />
              </span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;