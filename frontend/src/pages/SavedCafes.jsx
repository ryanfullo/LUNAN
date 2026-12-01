import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { MapPin, Coffee, ArrowRight } from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import SaveButton from '../components/SaveButton';

function SavedCafes() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    API.get('/saved')
      .then((res) => setItems(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load your saved cafés.'))
      .finally(() => setLoading(false));
  }, []);

  if (!user) return <Navigate to="/login" />;

  // Un-saving from this page removes the card right away
  const removeFromList = (placeId) => setItems((list) => list.filter((p) => p.id !== placeId));

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto w-full max-w-6xl px-6 py-10 lg:px-10">
        <h1 className="font-display text-4xl font-bold text-espresso">Saved cafés</h1>
        <p className="mt-1 text-latte">
          {loading ? 'Loading...' : `${items.length} café${items.length === 1 ? '' : 's'} you want to visit.`}
        </p>

        {error && (
          <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">
            {error}
          </p>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="mt-6 rounded-[2rem] bg-white/80 p-8 text-center ring-1 ring-sand backdrop-blur">
            <p className="text-latte">You have not saved any cafés yet.</p>
            <Link to="/places" className="mt-2 inline-block font-semibold text-moss underline">
              Explore cafés
            </Link>
          </div>
        )}

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <Link
              key={p.id}
              to={`/places/${p.id}`}
              className="group overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-sand transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br from-amber-200 via-orange-200 to-amber-300">
                {p.image ? (
                  <img
                    src={`/places/${p.image}`}
                    alt={p.name}
                    className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <Coffee size={56} className="text-white/80" strokeWidth={1.5} />
                )}
                <SaveButton
                  placeId={p.id}
                  saved
                  onChange={() => removeFromList(p.id)}
                  className="absolute right-3 top-3 z-10"
                />
              </div>

              <div className="p-5">
                <h3 className="font-display text-xl font-semibold group-hover:text-moss">{p.name}</h3>
                <p className="mt-1 flex items-center gap-1 text-sm text-latte">
                  <MapPin size={14} className="shrink-0" /> {p.address || 'No address listed'}
                </p>
                {p.description && (
                  <p className="mt-2 line-clamp-2 text-sm text-espresso/70">{p.description}</p>
                )}

                <div className="mt-4 flex items-center justify-between gap-3">
                  <p className="text-xs text-latte/70">
                    Saved {new Date(p.saved_at).toLocaleDateString()}
                  </p>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-moss text-white transition group-hover:bg-moss-dark">
                    <ArrowRight size={16} />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

export default SavedCafes;