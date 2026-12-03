import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Search, Award, Ban, RotateCcw, ShieldCheck, Download } from 'lucide-react'; // NEW: Download
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import Avatar from '../components/Avatar';
import { exportCsv, formatDateTime } from '../utils/exportCSV'; // NEW

const input =
  'w-full rounded-full bg-white px-5 py-3 text-sm ring-1 ring-sand outline-none placeholder:text-latte/70 focus:ring-moss';

const FILTERS = ['all', 'active', 'suspended'];

const pill = (active) =>
  `rounded-full px-5 py-2 text-sm font-medium capitalize transition ${
    active
      ? 'bg-moss text-white shadow'
      : 'bg-white/80 text-latte ring-1 ring-sand hover:bg-white hover:text-espresso'
  }`;

const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

function AdminUsers() {
  const me = JSON.parse(localStorage.getItem('user'));

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    API.get('/admin/users')
      .then((res) => setUsers(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load users.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === 'active' && u.is_suspended) return false;
      if (filter === 'suspended' && !u.is_suspended) return false;
      if (q && !u.username.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, search, filter]);

  if (!me || me.role !== 'admin') {
    return <Navigate to="/login" />;
  }

  const handleSuspend = async (u, suspended) => {
    const text = suspended
      ? `Suspend ${u.username}? They will be logged out and cannot log in until reactivated.`
      : `Reactivate ${u.username}?`;
    if (!window.confirm(text)) return;

    setError('');
    setMessage('');
    try {
      const res = await API.put(`/admin/users/${u.id}/suspend`, { suspended });
      setMessage(`${u.username}: ${res.data.message}`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update the user.');
    }
  };

  // NEW: ine-export ang nasa screen (kasama ang search at filter), walang admin account
  const exportRows = shown.filter((u) => u.role !== 'admin');

  const handleExport = () => {
    exportCsv(
      'users',
      [
        { header: 'Username', value: (u) => u.username },
        { header: 'Email', value: (u) => u.email },
        { header: 'Status', value: (u) => (u.is_suspended ? 'Suspended' : 'Active') },
        { header: 'Points', value: (u) => u.points },
        { header: 'Badge', value: (u) => u.badge || '' },
        { header: 'Reviews', value: (u) => u.reviews },
        { header: 'Ratings', value: (u) => u.ratings },
        { header: 'Crowd reports', value: (u) => u.crowd_reports },
        { header: 'Cafés suggested', value: (u) => u.cafes_suggested },
        { header: 'Joined', value: (u) => formatDateTime(u.created_at) },
      ],
      exportRows
    );
  };

  const suspendedCount = users.filter((u) => u.is_suspended).length;

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="font-display text-4xl font-bold text-espresso">User management</h1>
        <p className="mb-6 mt-1 text-latte">
          {users.length} account{users.length === 1 ? '' : 's'}
          {suspendedCount > 0 && ` · ${suspendedCount} suspended`}. Suspend users who abuse reviews or
          crowd reports.
        </p>

        {/* One big card: search + filters + user cards */}
        <section className="overflow-hidden rounded-[2rem] bg-white/90 shadow-md ring-1 ring-sand backdrop-blur">
          {/* Toolbar (NEW: dagdag na column para sa Export) */}
          <div className="grid gap-3 p-4 sm:p-6 md:grid-cols-[1fr_auto_auto]">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-latte"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by username or email"
                className={`${input} pl-11`}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button key={f} onClick={() => setFilter(f)} className={pill(filter === f)}>
                  {f}
                </button>
              ))}
            </div>

            {/* NEW: Export button */}
            <button
              type="button"
              onClick={handleExport}
              disabled={exportRows.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-moss px-5 py-2 text-sm font-semibold text-white transition hover:bg-moss-dark disabled:cursor-not-allowed disabled:opacity-40"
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
            ) : shown.length === 0 ? (
              <p className="p-8 text-center text-latte">No users match.</p>
            ) : (
              <ul className="space-y-3">
                {shown.map((u) => {
                  const isAdmin = u.role === 'admin';
                  return (
                    <li
                      key={u.id}
                      className={`rounded-3xl p-5 shadow-sm ring-1 ${
                        u.is_suspended ? 'bg-red-50 ring-red-100' : 'bg-white ring-sand'
                      }`}
                    >
                      <div className="flex flex-col gap-4 md:flex-row md:items-center">
                        <div className="flex min-w-0 flex-1 items-center gap-4">
                          <Avatar name={u.username} avatar={u.avatar} size={48} />
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 font-semibold text-espresso">
                              {u.username}
                              {isAdmin && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-moss/15 px-2 py-0.5 text-xs font-medium text-moss-dark">
                                  <ShieldCheck size={12} /> Admin
                                </span>
                              )}
                              {u.is_suspended ? (
                                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                                  Suspended
                                </span>
                              ) : null}
                            </p>
                            <p className="truncate text-sm text-latte">{u.email}</p>
                            <p className="text-xs text-latte/80">Joined {formatDate(u.created_at)}</p>
                          </div>
                        </div>

                        {!isAdmin && (
                          <div className="flex flex-col gap-2 text-sm text-latte md:w-80">
                            {/* Row 1: points + badge */}
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-sand px-3 py-1 text-xs font-bold text-moss-dark">
                                {u.points} pts
                              </span>
                              {u.badge && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-moss/10 px-2.5 py-1 text-xs font-medium text-moss-dark">
                                  <Award size={12} /> {u.badge}
                                </span>
                              )}
                            </div>
                            {/* Row 2: stats, laging nasa ilalim */}
                            <span className="text-xs">
                              {u.reviews} reviews · {u.ratings} ratings · {u.crowd_reports} reports ·{' '}
                              {u.cafes_suggested} cafés
                            </span>
                          </div>
                        )}

                        <div className="flex shrink-0 gap-2">
                          {!isAdmin && (
                            <Link
                              to={`/users/${u.id}`}
                              className="rounded-full px-4 py-2 text-sm font-medium text-latte ring-1 ring-sand hover:bg-sand"
                            >
                              Profile
                            </Link>
                          )}
                          {!isAdmin &&
                            (u.is_suspended ? (
                              <button
                                onClick={() => handleSuspend(u, false)}
                                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-moss-dark ring-1 ring-moss/40 hover:bg-moss/10"
                              >
                                <RotateCcw size={14} /> Reactivate
                              </button>
                            ) : (
                              <button
                                onClick={() => handleSuspend(u, true)}
                                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50"
                              >
                                <Ban size={14} /> Suspend
                              </button>
                            ))}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminUsers;