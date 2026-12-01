import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';

const BADGE = {
  pending: 'bg-amber-100 text-amber-800 ring-amber-200',
  approved: 'bg-moss/15 text-moss-dark ring-moss/30',
  rejected: 'bg-red-50 text-red-700 ring-red-100',
};

function MySubmissions() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/submissions/mine')
      .then((res) => setItems(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (!user) return <Navigate to="/login" />;

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto max-w-2xl px-6 py-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-bold text-espresso">My submissions</h1>
            <p className="mt-1 text-latte">Track the cafés you suggested.</p>
          </div>
          <Link
            to="/suggest"
            className="flex shrink-0 items-center gap-1 rounded-full bg-moss px-4 py-2 text-sm font-semibold text-white transition hover:bg-moss-dark"
          >
            <Plus size={16} /> Suggest
          </Link>
        </div>

        <div className="mt-6 space-y-3">
          {loading && <p className="text-latte">Loading...</p>}

          {!loading && items.length === 0 && (
            <div className="rounded-[2rem] bg-white/80 p-8 text-center ring-1 ring-sand backdrop-blur">
              <p className="text-latte">You have not suggested any cafés yet.</p>
              <Link to="/suggest" className="mt-2 inline-block font-semibold text-moss underline">
                Suggest your first café
              </Link>
            </div>
          )}

          {items.map((s) => (
            <div
              key={s.id}
              className="rounded-3xl bg-white/80 p-5 shadow-sm ring-1 ring-sand backdrop-blur"
            >
              {s.image && s.status !== 'rejected' && (
                <img src={`/places/${s.image}`} alt={s.name}
                  className="mb-3 h-36 w-full rounded-2xl object-cover"
                />
              )}

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-bold text-espresso">{s.name}</h3>
                  <p className="text-sm text-latte">{s.address || 'No address'}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ${BADGE[s.status]}`}
                >
                  {s.status}
                </span>
              </div>

              {s.status === 'pending' && (
                <p className="mt-3 text-sm text-latte">Waiting for admin review.</p>
              )}

              {s.status === 'approved' && (
                <p className="mt-3 text-sm text-moss-dark">
                  Approved! You earned 20 points.{' '}
                  {s.place_id && (
                    <Link to={`/places/${s.place_id}`} className="font-semibold underline">
                      View café
                    </Link>
                  )}
                </p>
              )}

              {s.status === 'rejected' && (
                <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">
                  Reason: {s.reject_reason}
                </p>
              )}

              <p className="mt-3 text-xs text-latte/70">
                Submitted {new Date(s.created_at).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default MySubmissions;