import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Send, MapPin, Store, ImagePlus, X } from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';

const ACTIVITIES = ['study', 'work', 'conversation', 'relaxation'];

const emptyForm = {
  name: '',
  address: '',
  description: '',
  tag_ids: [],
  activities: [],
};

const input =
  'w-full rounded-full bg-white px-5 py-3 text-sm ring-1 ring-sand outline-none placeholder:text-latte/70 focus:ring-moss';

function SuggestPlace() {
  const user = JSON.parse(localStorage.getItem('user'));

  const [tags, setTags] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    API.get('/places/tags').then((res) => setTags(res.data));
  }, []);

  useEffect(() => {
    if (!photo) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  if (!user) return <Navigate to="/login" />;
  if (user.role === 'admin') return <Navigate to="/admin/places" />;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const toggleItem = (field, value) => {
    const list = form[field];
    setForm({
      ...form,
      [field]: list.includes(value)
        ? list.filter((item) => item !== value)
        : [...list, value],
    });
  };

  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError('Image must be 3 MB or smaller.');
      e.target.value = '';
      return;
    }
    setError('');
    setPhoto(file);
    e.target.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSending(true);
    try {
      const data = new FormData();
      data.append('name', form.name);
      data.append('address', form.address);
      data.append('description', form.description);
      data.append('activities', form.activities.join(','));
      data.append('tag_ids', form.tag_ids.join(','));
      if (photo) data.append('image', photo);

      const res = await API.post('/submissions', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessage(res.data.message);
      setForm(emptyForm);
      setPhoto(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong.');
    } finally {
      setSending(false);
    }
  };

  const chip = (active) =>
    `cursor-pointer rounded-full px-4 py-2 text-sm capitalize ring-1 transition ${
      active
        ? 'bg-moss text-white ring-moss'
        : 'bg-white text-espresso ring-sand hover:ring-moss'
    }`;

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <p className="text-sm font-medium text-moss">Community feature</p>
        <h1 className="font-display text-4xl font-bold text-espresso">
          Share a café worth discovering
        </h1>
        <p className="mt-2 text-latte">
          Know a quiet café that is not on Lunan yet? Suggest it. An admin will
          review it, and you earn 20 points once it is approved.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 rounded-[2.25rem] bg-white/80 p-6 shadow-sm ring-1 ring-sand backdrop-blur sm:p-10"
        >
          {message && (
            <div className="mb-5 rounded-2xl bg-moss/10 px-4 py-3 text-sm text-moss-dark ring-1 ring-moss/30">
              {message}{' '}
              <Link to="/my-submissions" className="font-semibold underline">
                View my submissions
              </Link>
            </div>
          )}
          {error && (
            <p className="mb-5 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">
              {error}
            </p>
          )}

          <div className="space-y-4">
            <label className="flex items-center gap-3">
              <Store size={18} className="shrink-0 text-latte" />
              <input
                name="name"
                placeholder="Café name"
                value={form.name}
                onChange={handleChange}
                className={input}
              />
            </label>

            <label className="flex items-center gap-3">
              <MapPin size={18} className="shrink-0 text-latte" />
              <input
                name="address"
                placeholder="Address (e.g. Imus, Cavite)"
                value={form.address}
                onChange={handleChange}
                className={input}
              />
            </label>

            <textarea
              name="description"
              placeholder="What makes this café special?"
              value={form.description}
              onChange={handleChange}
              rows={5}
              className="w-full rounded-3xl bg-white px-5 py-3 text-sm ring-1 ring-sand outline-none placeholder:text-latte/70 focus:ring-moss"
            />
          </div>

          <div className="mt-8">
            <p className="mb-3 text-sm font-semibold text-espresso">Photo</p>
            {preview ? (
              <div className="relative overflow-hidden rounded-3xl ring-1 ring-sand">
                <img src={preview} alt="Preview" className="h-64 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  aria-label="Remove photo"
                  className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-espresso shadow hover:bg-white"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <label className="flex h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-sand bg-white/60 text-latte transition hover:border-moss hover:text-moss">
                <ImagePlus size={28} />
                <span className="text-sm">Click to add a photo (JPG, PNG, WEBP, max 3 MB)</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhoto}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="mt-8">
            <p className="mb-3 text-sm font-semibold text-espresso">Good for</p>
            <div className="flex flex-wrap gap-2.5">
              {ACTIVITIES.map((a) => (
                <button
                  type="button"
                  key={a}
                  onClick={() => toggleItem('activities', a)}
                  className={chip(form.activities.includes(a))}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8">
            <p className="mb-3 text-sm font-semibold text-espresso">Practical details</p>
            <div className="flex flex-wrap gap-2.5">
              {tags.map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => toggleItem('tag_ids', t.id)}
                  className={chip(form.tag_ids.includes(t.id))}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <button
            disabled={sending}
            className="mt-10 flex w-full items-center justify-center gap-2 rounded-full bg-moss py-3.5 text-sm font-semibold text-white transition hover:bg-moss-dark disabled:opacity-60"
          >
            {sending ? 'Sending...' : 'Submit for review'} <Send size={16} />
          </button>

          <p className="mt-5 text-center text-sm text-latte">
            <Link to="/my-submissions" className="font-medium text-moss underline">
              See my submissions
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}

export default SuggestPlace;