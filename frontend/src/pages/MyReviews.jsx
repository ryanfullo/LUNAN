import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Coffee, Compass, ArrowLeft } from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import getImageUrl from '../utils/imageUrl';

function MyReviews() {
  const user = JSON.parse(localStorage.getItem('user'));
  const navigate = useNavigate();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  const load = () =>
    API.get('/reviews/mine')
      .then((res) => setItems(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load your reviews.'))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  if (!user) return <Navigate to="/login" />;

  // Kung mali ang route ng My profile mo, palitan dito
  const PROFILE_FALLBACK = `/users/${user.id}`;

  // Bumalik sa pinanggalingan; kung wala (bagong tab), pumunta sa profile
  const goBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate(PROFILE_FALLBACK);
  };

  const startEdit = (r) => {
    setEditingId(r.id);
    setEditText(r.body);
    setMessage('');
    setError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleUpdate = async (id) => {
    setMessage('');
    setError('');
    try {
      await API.put(`/reviews/${id}`, { body: editText });
      cancelEdit();
      setMessage('Review updated.');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update review.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review?')) return;
    setMessage('');
    setError('');
    try {
      await API.delete(`/reviews/${id}`);
      setMessage('Review deleted.');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete review.');
    }
  };

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto max-w-4xl px-5 py-10 sm:px-6 lg:py-14">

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
            <h1 className="font-display text-4xl font-bold text-espresso">My reviews</h1>
            <p className="mt-2 text-sm text-latte sm:text-base">
              Everything you have shared about the cafés you visited.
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

        {/* Messages */}
        {message && (
          <p className="mb-5 rounded-2xl bg-moss/10 px-4 py-3 text-sm text-moss-dark ring-1 ring-moss/30">
            {message}
          </p>
        )}
        {error && (
          <p className="mb-5 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">
            {error}
          </p>
        )}

        {/* Main Reviews Container */}
        <section className="overflow-hidden rounded-[2.25rem] border border-[#E8DECE] bg-[#FFFDFA]/90 shadow-[0_8px_30px_rgba(91,76,54,0.08)] backdrop-blur-md">

          {/* Container Header */}
          <div className="flex items-center justify-between gap-3 border-b border-sand/80 px-5 py-5 sm:px-8 sm:py-6">
            <div>
              <h2 className="font-display text-xl font-bold text-espresso sm:text-2xl">
                Your café reviews
              </h2>
              <p className="mt-1 text-sm text-latte sm:text-base">
                Edit or delete your reviews anytime.
              </p>
            </div>

            {!loading && (
              <span className="shrink-0 rounded-full bg-[#F0EADD] px-3.5 py-1.5 text-xs font-semibold text-moss-dark sm:text-sm">
                {items.length} {items.length === 1 ? 'review' : 'reviews'}
              </span>
            )}
          </div>

          {/* Reviews Content */}
          <div className="space-y-5 p-4 sm:p-7">

            {loading && (
              <div className="py-14 text-center">
                <p className="text-sm text-latte sm:text-base">Loading your reviews...</p>
              </div>
            )}

            {!loading && items.length === 0 && (
              <div className="rounded-3xl border border-dashed border-[#DCCFB9] bg-[#F8F4EC]/70 px-6 py-14 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#EDE7DA] text-moss">
                  <Coffee size={26} />
                </div>

                <h3 className="font-display text-xl font-bold text-espresso sm:text-2xl">
                  No reviews yet
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm text-latte sm:text-base">
                  Visited a café lately? Share what you think and earn points while helping others.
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

            {!loading && items.map((r) => (
              <article
                key={r.id}
                className="rounded-3xl border border-[#EAE2D6] bg-white p-4 shadow-[0_2px_8px_rgba(91,76,54,0.04)] transition duration-200 hover:border-[#D8CCB9] hover:shadow-[0_5px_15px_rgba(91,76,54,0.07)] sm:p-6"
              >
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-moss/10 text-moss">
                    {r.place_image ? (
                      <img
                        src={getImageUrl(r.place_image)}
                        alt={r.place_name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Coffee size={22} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <Link
                      to={`/places/${r.place_id}`}
                      className="block truncate font-display text-lg font-bold text-espresso hover:text-moss hover:underline sm:text-xl"
                    >
                      {r.place_name}
                    </Link>
                    <p className="mt-0.5 text-xs text-latte/70 sm:text-sm">
                      Reviewed {new Date(r.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {editingId === r.id ? (
                  <div className="mt-4">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={3}
                      className="w-full rounded-2xl bg-white p-3 text-sm outline-none ring-1 ring-sand focus:ring-moss sm:text-base"
                    />
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => handleUpdate(r.id)}
                        className="rounded-full bg-moss px-5 py-1.5 text-sm font-semibold text-white transition hover:bg-moss-dark"
                      >
                        Save
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="rounded-full px-5 py-1.5 text-sm text-latte ring-1 ring-sand transition hover:bg-sand/40"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mt-4 rounded-2xl bg-[#F8F4EC]/80 px-4 py-3.5">
                      <p className="text-sm text-espresso/80 sm:text-base">{r.body}</p>
                    </div>
                    <div className="mt-4 flex gap-4 text-sm">
                      <button
                        onClick={() => startEdit(r)}
                        className="font-medium text-moss hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(r.id)}
                        className="font-medium text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>

          {/* Container Footer */}
          {!loading && items.length > 0 && (
            <div className="border-t border-sand/80 bg-[#FAF7F1]/70 px-5 py-4 sm:px-8">
              <p className="text-center text-xs text-latte sm:text-sm">
                Thank you for helping the LUNAN community with your honest reviews.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default MyReviews;