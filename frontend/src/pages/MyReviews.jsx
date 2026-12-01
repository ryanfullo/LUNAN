import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Coffee } from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';

function MyReviews() {
  const user = JSON.parse(localStorage.getItem('user'));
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

      <main className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="font-display text-4xl font-bold text-espresso">My reviews</h1>
        <p className="mt-1 text-latte">
          {items.length} review{items.length === 1 ? '' : 's'} you have written.
        </p>

        {message && (
          <p className="mt-4 rounded-2xl bg-moss/10 px-4 py-3 text-sm text-moss-dark ring-1 ring-moss/30">
            {message}
          </p>
        )}
        {error && (
          <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">
            {error}
          </p>
        )}

        <div className="mt-6 space-y-3">
          {loading && <p className="text-latte">Loading...</p>}

          {!loading && items.length === 0 && (
            <div className="rounded-[2rem] bg-white/80 p-8 text-center ring-1 ring-sand backdrop-blur">
              <p className="text-latte">You have not written any reviews yet.</p>
              <Link to="/places" className="mt-2 inline-block font-semibold text-moss underline">
                Explore cafés
              </Link>
            </div>
          )}

          {items.map((r) => (
            <div
              key={r.id}
              className="rounded-3xl bg-white/80 p-5 shadow-sm ring-1 ring-sand backdrop-blur"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-moss/10 text-moss">
                  {r.place_image ? (
                    <img
                      src={`/places/${r.place_image}`}
                      alt={r.place_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Coffee size={20} />
                  )}
                </div>
                <div className="min-w-0">
                  <Link
                    to={`/places/${r.place_id}`}
                    className="block truncate font-display text-lg font-bold text-espresso hover:text-moss hover:underline"
                  >
                    {r.place_name}
                  </Link>
                  <p className="text-xs text-latte/70">
                    {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {editingId === r.id ? (
                <div className="mt-3">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    rows={3}
                    className="w-full rounded-2xl bg-white p-3 text-sm outline-none ring-1 ring-sand focus:ring-moss"
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => handleUpdate(r.id)}
                      className="rounded-full bg-moss px-4 py-1 text-sm font-semibold text-white hover:bg-moss-dark"
                    >
                      Save
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="rounded-full px-4 py-1 text-sm text-latte ring-1 ring-sand"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="mt-3 text-sm text-espresso/80">{r.body}</p>
                  <div className="mt-3 flex gap-3 text-xs">
                    <button onClick={() => startEdit(r)} className="font-medium text-moss hover:underline">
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
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default MyReviews;