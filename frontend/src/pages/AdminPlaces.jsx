import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { ImagePlus, X, Pencil, Trash2, MapPin, Star, ArrowRight, UserRound, Coffee, Search } from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';

const ACTIVITIES = ['study', 'work', 'conversation', 'relaxation'];

const MAX_IMAGES = 6;
const MAX_SIZE = 3 * 1024 * 1024; // 3 MB each
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const emptyForm = {
  name: '',
  address: '',
  description: '',
  latitude: '',
  longitude: '',
  images: [], // filenames; the first one is the cover photo
  tag_ids: [],
  activities: [],
};

const input =
  'w-full rounded-full bg-white px-5 py-3 text-sm ring-1 ring-sand outline-none placeholder:text-latte/70 focus:ring-moss';

const chip = (active) =>
  `cursor-pointer rounded-full px-4 py-2 text-sm capitalize ring-1 transition ${
    active ? 'bg-moss text-white ring-moss' : 'bg-white text-espresso ring-sand hover:ring-moss'
  }`;

// A place counts as user-submitted if the backend marks it so.
const isUserSubmitted = (p) =>
  p.source === 'user' || Boolean(p.submitted_by) || Boolean(p.submitted_by_username);

const MAX_CHIPS = 3;

function PlaceCard({ p, onEdit, onDelete, showSubmitter }) {
  const rating = p.rating ?? p.avg_rating;

  const activityChips = (p.activities || []).map((a) => ({ key: `a-${a}`, label: a, type: 'activity' }));
  const tagChips = (p.tags || []).map((t) => ({ key: `t-${t.id}`, label: t.name, type: 'tag' }));
  const allChips = [...activityChips, ...tagChips];
  const shownChips = allChips.slice(0, MAX_CHIPS);
  const extra = allChips.length - shownChips.length;

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-sand transition hover:-translate-y-0.5 hover:shadow-md">
      {/* Image */}
      <div className="relative h-40 w-full bg-gradient-to-br from-amber-100 via-amber-200 to-amber-300">
        {p.image ? (
          <img src={`/places/${p.image}`} alt={p.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white/80">
            <Coffee size={44} strokeWidth={1.5} />
          </div>
        )}

        {/* Admin actions */}
        <div className="absolute right-3 top-3 flex gap-1.5">
          <button
            type="button"
            onClick={() => onEdit(p)}
            aria-label={`Edit ${p.name}`}
            title="Edit"
            className="rounded-full bg-white/90 p-2 text-moss-dark shadow-sm transition hover:bg-white"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(p.id)}
            aria-label={`Delete ${p.name}`}
            title="Delete"
            className="rounded-full bg-white/90 p-2 text-red-600 shadow-sm transition hover:bg-white"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-display text-lg font-semibold text-espresso">{p.name}</h3>
          {rating != null && Number(rating) > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-xs text-latte">
              <Star size={12} className="fill-amber-400 text-amber-400" /> {Number(rating).toFixed(1)}
            </span>
          )}
        </div>

        <p className="mt-1 flex items-center gap-1 text-sm text-latte">
          <MapPin size={13} className="shrink-0" />
          <span className="truncate">{p.address || 'No address'}</span>
        </p>

        {showSubmitter && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-latte">
            <UserRound size={12} />
            <span className="truncate">by {p.submitted_by_username || 'a user'}</span>
            <span className="rounded-full bg-moss/10 px-2 py-0.5 font-medium capitalize text-moss-dark">
              {p.status || 'approved'}
            </span>
          </p>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="flex flex-wrap gap-1.5">
            {shownChips.map((c) => (
              <span
                key={c.key}
                className={`rounded-full px-2.5 py-1 text-xs capitalize ${
                  c.type === 'activity' ? 'bg-moss/10 text-moss-dark' : 'bg-sand text-latte'
                }`}
              >
                {c.label}
              </span>
            ))}
            {extra > 0 && (
              <span className="rounded-full bg-sand px-2.5 py-1 text-xs text-latte">+{extra}</span>
            )}
          </div>

          <Link
            to={`/places/${p.id}`}
            aria-label={`View ${p.name}`}
            title="View"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-moss text-white transition hover:bg-moss-dark"
          >
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}

function AdminPlaces() {
  const user = JSON.parse(localStorage.getItem('user'));
  const isAdmin = user?.role === 'admin';
  const [searchParams, setSearchParams] = useSearchParams();

  const [places, setPlaces] = useState([]);
  const [tags, setTags] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');

  const loadPlaces = () => {
    API.get('/places').then((res) => setPlaces(res.data));
  };

  useEffect(() => {
    loadPlaces();
    API.get('/places/tags').then((res) => setTags(res.data));
  }, []);

  // The list from /places only has the cover photo, so load the full place
  // (with all its photos) before opening the form. Otherwise saving would drop the extra photos.
  const fillForm = async (place) => {
    setError('');
    setMessage('');
    try {
      const res = await API.get(`/places/${place.id}`);
      const full = res.data;

      setEditingId(full.id);
      setForm({
        name: full.name || '',
        address: full.address || '',
        description: full.description || '',
        latitude: full.latitude || '',
        longitude: full.longitude || '',
        images: full.images?.length ? full.images : full.image ? [full.image] : [],
        tag_ids: (full.tags || []).map((t) => t.id),
        activities: full.activities || [],
      });
      // Sa desktop, kita na agad ang form (sticky). Sa mobile lang mag-scroll pataas.
      if (window.innerWidth < 1024) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      setError('Could not load this place and its photos. Please try again.');
    }
  };

  // Open a place in the edit form when arriving from "Edit café details" (?edit=<id>)
  useEffect(() => {
    const editId = searchParams.get('edit');
    if (!isAdmin || !editId || places.length === 0) return;
    const target = places.find((p) => String(p.id) === editId);
    if (target) fillForm(target);
    setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, searchParams]);

  // Search matches name or address
  const filteredPlaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return places;
    return places.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.address || '').toLowerCase().includes(q)
    );
  }, [places, search]);

  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" />;
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const toggleItem = (field, value) => {
    const list = form[field];
    setForm({
      ...form,
      [field]: list.includes(value) ? list.filter((item) => item !== value) : [...list, value],
    });
  };

  // Upload the chosen photos one by one (so file names never clash)
  const handleImages = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setError('');
    setMessage('');

    const room = MAX_IMAGES - form.images.length;
    if (room <= 0) {
      setError(`You can add up to ${MAX_IMAGES} photos.`);
      return;
    }

    const problems = [];
    const valid = [];
    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        problems.push(`${file.name}: only JPG, PNG, or WEBP.`);
      } else if (file.size > MAX_SIZE) {
        problems.push(`${file.name}: must be 3 MB or smaller.`);
      } else {
        valid.push(file);
      }
    }

    const toUpload = valid.slice(0, room);
    if (valid.length > room) {
      problems.push(`Only ${room} more photo${room === 1 ? '' : 's'} could be added (max ${MAX_IMAGES}).`);
    }

    if (toUpload.length === 0) {
      setError(problems.join(' '));
      return;
    }

    setUploading(true);
    const uploaded = [];
    for (const file of toUpload) {
      try {
        const data = new FormData();
        data.append('image', file);
        const res = await API.post('/upload', data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        uploaded.push(res.data.filename);
      } catch (err) {
        problems.push(`${file.name}: ${err.response?.data?.message || 'could not be uploaded.'}`);
      }
    }

    if (uploaded.length > 0) {
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploaded].slice(0, MAX_IMAGES) }));
    }
    setError(problems.join(' '));
    setUploading(false);
  };

  const removeImage = (index) => {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
  };

  // Move a photo to the front: it becomes the cover photo
  const makeCover = (index) => {
    setForm((prev) => ({
      ...prev,
      images: [prev.images[index], ...prev.images.filter((_, i) => i !== index)],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (uploading) return;
    setError('');
    setMessage('');
    try {
      if (editingId) {
        await API.put(`/places/${editingId}`, form);
        setMessage('Place updated.');
      } else {
        await API.post('/places', form);
        setMessage('Place added.');
      }
      setForm(emptyForm);
      setEditingId(null);
      loadPlaces();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong.');
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this place?')) return;
    setError('');
    setMessage('');
    try {
      await API.delete(`/places/${id}`);
      if (id === editingId) cancelEdit();
      setMessage('Place deleted.');
      loadPlaces();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete.');
    }
  };

  const hasSearch = Boolean(search.trim());
  const userPlaces = filteredPlaces.filter(isUserSubmitted);
  const adminPlaces = filteredPlaces.filter((p) => !isUserSubmitted(p));

  // Auto-fill: mas malapad ang screen, mas maraming columns
  const cardGrid = 'grid gap-5 grid-cols-[repeat(auto-fill,minmax(17rem,1fr))]';
  const emptyBox = 'rounded-3xl bg-white/70 p-8 text-center text-latte ring-1 ring-sand';

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      {/* Walang max-width: sakop ang buong screen */}
      <main className="w-full px-4 py-8 sm:px-6 lg:px-10 2xl:px-14">
        <h1 className="font-display text-4xl font-bold text-espresso">Manage places</h1>
        <p className="mb-8 mt-1 text-latte">Add, edit, and organize all café listings in Lunan.</p>

        <div className="grid items-start gap-8 lg:grid-cols-[28rem_minmax(0,1fr)] 2xl:grid-cols-[32rem_minmax(0,1fr)]">
          {/* LEFT: form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-[2rem] bg-white/80 p-6 shadow-sm ring-1 ring-sand backdrop-blur sm:p-8 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
          >
            <h2 className="mb-4 font-display text-2xl font-semibold">
              {editingId ? 'Edit place' : 'Add a place'}
            </h2>

            {message && (
              <p className="mb-4 rounded-2xl bg-moss/10 px-4 py-3 text-sm text-moss-dark ring-1 ring-moss/30">
                {message}
              </p>
            )}
            {error && (
              <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">
                {error}
              </p>
            )}

            <div className="grid gap-3">
              <input name="name" placeholder="Café name" value={form.name} onChange={handleChange} className={input} />
              <input name="address" placeholder="Address" value={form.address} onChange={handleChange} className={input} />
              <textarea
                name="description"
                placeholder="Description"
                value={form.description}
                onChange={handleChange}
                rows={3}
                className="w-full rounded-3xl bg-white px-5 py-3 text-sm ring-1 ring-sand outline-none placeholder:text-latte/70 focus:ring-moss"
              />
              <div className="grid grid-cols-2 gap-3">
                <input name="latitude" placeholder="Latitude" value={form.latitude} onChange={handleChange} className={input} />
                <input name="longitude" placeholder="Longitude" value={form.longitude} onChange={handleChange} className={input} />
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <p className="text-sm font-semibold">Photos</p>
                <p className="text-xs text-latte">
                  {form.images.length} / {MAX_IMAGES}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {form.images.map((filename, index) => (
                  <div
                    key={filename}
                    className="group relative aspect-square overflow-hidden rounded-2xl ring-1 ring-sand"
                  >
                    <img src={`/places/${filename}`} alt={`Photo ${index + 1}`} className="h-full w-full object-cover" />

                    {index === 0 && (
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-moss px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                        Cover
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label={`Remove photo ${index + 1}`}
                      className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 shadow transition hover:bg-white"
                    >
                      <X size={14} />
                    </button>

                    {index !== 0 && (
                      <button
                        type="button"
                        onClick={() => makeCover(index)}
                        className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-center gap-1 rounded-full bg-white/90 py-1 text-[11px] font-medium text-moss-dark shadow transition hover:bg-white"
                      >
                        <Star size={11} /> Make cover
                      </button>
                    )}
                  </div>
                ))}

                {form.images.length < MAX_IMAGES && (
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-sand bg-white/60 text-center text-latte transition hover:border-moss hover:text-moss">
                    <ImagePlus size={22} />
                    <span className="px-1 text-xs">{uploading ? 'Uploading...' : 'Add photos'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleImages}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <p className="mt-2 text-xs text-latte">
                The first photo is the cover. JPG, PNG, or WEBP, max 3 MB each, up to {MAX_IMAGES} photos.
              </p>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-sm font-semibold">Good for</p>
              <div className="flex flex-wrap gap-2">
                {ACTIVITIES.map((a) => (
                  <button type="button" key={a} onClick={() => toggleItem('activities', a)} className={chip(form.activities.includes(a))}>
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-sm font-semibold">Practical details</p>
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <button type="button" key={t.id} onClick={() => toggleItem('tag_ids', t.id)} className={chip(form.tag_ids.includes(t.id))}>
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-7 flex gap-3">
              <button
                disabled={uploading}
                className="rounded-full bg-moss px-6 py-3 text-sm font-semibold text-white transition hover:bg-moss-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {editingId ? 'Save changes' : 'Add place'}
              </button>
              {editingId && (
                <button type="button" onClick={cancelEdit} className="rounded-full px-6 py-3 text-sm text-latte ring-1 ring-sand hover:bg-sand">
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* RIGHT: search + place cards */}
          <div className="min-w-0">
            <div className="mb-8 grid gap-3 rounded-[2rem] bg-white/80 p-4 shadow-sm ring-1 ring-sand backdrop-blur sm:grid-cols-[1fr_auto]">
              <div className="relative">
                <Search size={16} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-latte" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name or address"
                  className={`${input} pl-11`}
                />
              </div>

              <button
                type="button"
                onClick={() => setSearch('')}
                disabled={!hasSearch}
                className="rounded-full px-5 py-3 text-sm text-latte ring-1 ring-sand transition hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
              >
                Clear
              </button>
            </div>

            <p className="-mt-4 mb-6 text-sm text-latte">
              Showing {filteredPlaces.length} of {places.length} café{places.length === 1 ? '' : 's'}
            </p>

            <h2 className="font-display text-2xl font-semibold">Places added by admin ({adminPlaces.length})</h2>
            <p className="mb-4 text-sm text-latte">Listings created directly by an admin.</p>
            {adminPlaces.length > 0 ? (
              <div className={`mb-12 ${cardGrid}`}>
                {adminPlaces.map((p) => (
                  <PlaceCard key={p.id} p={p} onEdit={fillForm} onDelete={handleDelete} />
                ))}
              </div>
            ) : (
              <p className={`mb-12 ${emptyBox}`}>
                {hasSearch ? 'No admin-added places match your search.' : 'No admin-added places yet.'}
              </p>
            )}

            <h2 className="font-display text-2xl font-semibold">Places submitted by users ({userPlaces.length})</h2>
            <p className="mb-4 text-sm text-latte">
              Approved user submissions. Pending ones stay in the Submissions tab until approved.
            </p>
            {userPlaces.length > 0 ? (
              <div className={cardGrid}>
                {userPlaces.map((p) => (
                  <PlaceCard key={p.id} p={p} onEdit={fillForm} onDelete={handleDelete} showSubmitter />
                ))}
              </div>
            ) : (
              <p className={emptyBox}>
                {hasSearch ? 'No user-submitted places match your search.' : 'No user-submitted places yet.'}
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminPlaces;