import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { MapPin, Coffee, ArrowRight, ArrowLeft, Compass } from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import SaveButton from '../components/SaveButton';
import getImageUrl from '../utils/imageUrl';

function SavedCafes() {
  const user = JSON.parse(localStorage.getItem('user'));
  const navigate = useNavigate();
  const location = useLocation();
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

  // Kung mmali ang route ng My profile mo, palitan dito
  const PROFILE_FALLBACK = `/users/${user.id}`;

  // Bumalik sa pinanggalingan; kung wala (bagong tab), pumunta sa profile
  const goBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate(PROFILE_FALLBACK);
  };

  // Un-saving from this page removes the card right away
  const removeFromList = (placeId) => setItems((list) => list.filter((p) => p.id !== placeId));

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-6 lg:py-14">

        {/* Back button */}
        <button
          type="button"
          onClick={goBack}
          className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-medium text-latte shadow-sm ring-1 ring-sand backdrop-blur transition hover:bg-white hover:text-espresso"
        >
          <ArrowLeft size={16} />
          Back
        </button>

        {/* Page Heading */}
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-bold text-espresso">Saved cafés</h1>
            <p className="mt-2 text-sm text-latte sm:text-base">
              Your list of cafés you want to visit.
            </p>
          </div>

          <Link
            to="/places"
            className="flex shrink-0 items-center gap-2 rounded-full bg-moss px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-moss-dark hover:shadow-md sm:px-5 sm:py-3 sm:text-base"
          >
            <Compass size={17} />
            Explore cafés
          </Link>
        </div>

        {/* Error */}
        {error && (
          <p className="mb-5 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">
            {error}
          </p>
        )}

        {/* Main Saved Container */}
        <section className="overflow-hidden rounded-[2.25rem] border border-[#E8DECE] bg-[#FFFDFA]/90 shadow-[0_8px_30px_rgba(91,76,54,0.08)] backdrop-blur-md">

          {/* Container Header */}
          <div className="flex items-center justify-between gap-3 border-b border-sand/80 px-5 py-5 sm:px-8 sm:py-6">
            <div>
              <h2 className="font-display text-xl font-bold text-espresso sm:text-2xl">
                Your saved places
              </h2>
              <p className="mt-1 text-sm text-latte sm:text-base">
                Tap the heart on a café to remove it from your list.
              </p>
            </div>

            {!loading && !error && (
              <span className="shrink-0 rounded-full bg-[#F0EADD] px-3.5 py-1.5 text-xs font-semibold text-moss-dark sm:text-sm">
                {items.length} saved
              </span>
            )}
          </div>

          {/* Saved Content */}
          <div className="p-4 sm:p-7">

            {loading && (
              <div className="py-14 text-center">
                <p className="text-sm text-latte sm:text-base">Loading your saved cafés...</p>
              </div>
            )}

            {!loading && !error && items.length === 0 && (
              <div className="rounded-3xl border border-dashed border-[#DCCFB9] bg-[#F8F4EC]/70 px-6 py-14 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#EDE7DA] text-moss">
                  <Coffee size={26} />
                </div>

                <h3 className="font-display text-xl font-bold text-espresso sm:text-2xl">
                  No saved cafés yet
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm text-latte sm:text-base">
                  Tap the heart on any café you like and it will show up here for later.
                </p>

                <Link
                  to="/places"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-moss px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-moss-dark sm:text-base"
                >
                  <Compass size={17} />
                  Explore cafés
                </Link>
              </div>
            )}

            {!loading && items.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((p) => (
                  <Link
                    key={p.id}
                    to={`/places/${p.id}`}
                    className="group overflow-hidden rounded-3xl border border-[#EAE2D6] bg-white shadow-[0_2px_8px_rgba(91,76,54,0.04)] transition duration-200 hover:-translate-y-1 hover:border-[#D8CCB9] hover:shadow-[0_8px_20px_rgba(91,76,54,0.10)]"
                  >
                    <div className="relative flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br from-amber-200 via-orange-200 to-amber-300">
                      {p.image ? (
                        <img
                          src={getImageUrl(p.image)}
                          alt={p.name}
                          className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <Coffee size={52} className="text-white/80" strokeWidth={1.5} />
                      )}
                      <SaveButton
                        placeId={p.id}
                        saved
                        onChange={() => removeFromList(p.id)}
                        className="absolute right-3 top-3 z-10"
                      />
                    </div>

                    <div className="p-4 sm:p-5">
                      <h3 className="font-display text-lg font-bold text-espresso group-hover:text-moss sm:text-xl">
                        {p.name}
                      </h3>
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
            )}
          </div>

          {/* Container Footer */}
          {!loading && items.length > 0 && (
            <div className="border-t border-sand/80 bg-[#FAF7F1]/70 px-5 py-4 sm:px-8">
              <p className="text-center text-xs text-latte sm:text-sm">
                Happy exploring! Your saved cafés are waiting for your next visit.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default SavedCafes;