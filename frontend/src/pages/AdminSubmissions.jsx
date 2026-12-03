import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Check, X, User, Images, Download } from 'lucide-react'; // NEW: Download
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import PhotoViewer from '../components/PhotoViewer';
import { exportCsv, formatDateTime } from '../utils/exportCSV'; // NEW
import getImageUrl from '../utils/imageUrl';

const BADGE = {
  pending: 'bg-amber-100 text-amber-800 ring-amber-200',
  approved: 'bg-moss/15 text-moss-dark ring-moss/30',
  rejected: 'bg-red-50 text-red-700 ring-red-100',
};

const FILTERS = ['pending', 'approved', 'rejected', 'all'];

const pill = (active) =>
  `rounded-full px-5 py-2 text-sm font-medium capitalize transition ${
    active
      ? 'bg-moss text-white shadow'
      : 'bg-white/80 text-latte ring-1 ring-sand hover:bg-white hover:text-espresso'
  }`;

// All photos of a suggestion, cover first. Older ones may only have the single `image`.
const photosOf = (s) => {
  if (s.status === 'rejected') return [];
  if (s.images?.length) return s.images;
  return s.image ? [s.image] : [];
};

function AdminSubmissions() {
  const user = JSON.parse(localStorage.getItem('user'));

  const [items, setItems] = useState([]);
  const [tags, setTags] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [rejectingId, setRejectingId] = useState(null);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [viewer, setViewer] = useState(null); // { images, index, title } or null

  const load = () => {
    API.get('/submissions').then((res) => setItems(res.data));
  };

  useEffect(() => {
    load();
    API.get('/places/tags').then((res) => setTags(res.data));
  }, []);

  // Only admins can open this page
  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" />;
  }

  const tagNames = (ids) =>
    (ids || '')
      .split(',')
      .map((id) => tags.find((t) => t.id === Number(id))?.name)
      .filter(Boolean);

  const handleApprove = async (id) => {
    setError('');
    setMessage('');
    try {
      const res = await API.put(`/submissions/${id}/approve`);
      setMessage(`${res.data.message} (+${res.data.points} points to the user)`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not approve.');
    }
  };

  const handleReject = async (id) => {
    setError('');
    setMessage('');
    if (!reason.trim()) {
      setError('Please write a reason for rejecting.');
      return;
    }
    try {
      await API.put(`/submissions/${id}/reject`, { reason });
      setMessage('Submission rejected.');
      setRejectingId(null);
      setReason('');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reject.');
    }
  };

  const shown = filter === 'all' ? items : items.filter((s) => s.status === filter);
  const pendingCount = items.filter((s) => s.status === 'pending').length;

  // NEW: ine-export ang nasa screen (kung anong status filter ang napili)
  const handleExport = () => {
    exportCsv(
      `submissions-${filter}`,
      [
        { header: 'Café', value: (s) => s.name },
        { header: 'Address', value: (s) => s.address || '' },
        { header: 'Description', value: (s) => s.description || '' },
        {
          header: 'Activities',
          value: (s) => (s.activities ? s.activities.split(',').join(', ') : ''),
        },
        { header: 'Practical details', value: (s) => tagNames(s.tag_ids).join(', ') },
        { header: 'Status', value: (s) => s.status },
        { header: 'Reject reason', value: (s) => (s.status === 'rejected' ? s.reject_reason || '' : '') },
        { header: 'Suggested by', value: (s) => s.username },
        { header: 'Date', value: (s) => formatDateTime(s.created_at) },
      ],
      shown
    );
  };

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="font-display text-4xl font-bold text-espresso">Café submissions</h1>
        <p className="mb-6 mt-1 text-latte">
          Review cafés suggested by users. {pendingCount} waiting for review.
        </p>

        {/* Filters + NEW: Export button */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={pill(filter === f)}>
                {f}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={shown.length === 0}
            className="inline-flex items-center gap-2 rounded-full bg-moss px-5 py-2 text-sm font-semibold text-white transition hover:bg-moss-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download size={16} /> Export CSV
          </button>
        </div>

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

        <div className="space-y-4">
          {shown.map((s) => {
            const photos = photosOf(s);

            return (
              <div
                key={s.id}
                className="rounded-3xl bg-white/80 p-5 shadow-sm ring-1 ring-sand backdrop-blur"
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  {photos.length > 0 && (
                    <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-2xl sm:w-52">
                      <button
                        type="button"
                        onClick={() => setViewer({ images: photos, index: 0, title: s.name })}
                        aria-label={`View photos of ${s.name}`}
                        className="h-full w-full cursor-zoom-in"
                      >
                        <img
                          src={getImageUrl(photos[0])}
                          alt={s.name}
                          className="h-full w-full object-cover"
                        />
                      </button>

                      {photos.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setViewer({ images: photos, index: 1, title: s.name })}
                          aria-label={`View ${photos.length - 1} more photo${photos.length - 1 === 1 ? '' : 's'}`}
                          className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-espresso shadow-md transition hover:bg-white"
                        >
                          <Images size={13} /> +{photos.length - 1}
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-2xl font-bold text-espresso">{s.name}</h3>
                        <p className="text-sm text-latte">{s.address || 'No address'}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ${BADGE[s.status]}`}
                      >
                        {s.status}
                      </span>
                    </div>

                    {s.description && <p className="mt-2 text-sm text-espresso">{s.description}</p>}

                    {(s.activities || s.tag_ids) && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {(s.activities ? s.activities.split(',') : []).map((a) => (
                          <span
                            key={a}
                            className="rounded-full bg-moss/10 px-2.5 py-1 text-xs font-medium capitalize text-moss-dark"
                          >
                            {a}
                          </span>
                        ))}
                        {tagNames(s.tag_ids).map((t) => (
                          <span key={t} className="rounded-full bg-sand px-2.5 py-1 text-xs text-latte">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="mt-3 flex items-center gap-1 text-xs text-latte/80">
                      <User size={12} /> Suggested by {s.username} on{' '}
                      {new Date(s.created_at).toLocaleDateString()}
                    </p>

                    {s.status === 'rejected' && (
                      <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">
                        Reason: {s.reject_reason}
                      </p>
                    )}
                  </div>
                </div>

                {s.status === 'pending' && (
                  <div className="mt-4 border-t border-sand pt-4">
                    {rejectingId === s.id ? (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Reason for rejecting (the user will see this)"
                          className="w-full rounded-full bg-white px-5 py-2.5 text-sm ring-1 ring-sand outline-none placeholder:text-latte/70 focus:ring-moss"
                        />
                        <button
                          onClick={() => handleReject(s.id)}
                          className="shrink-0 rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                        >
                          Confirm reject
                        </button>
                        <button
                          onClick={() => {
                            setRejectingId(null);
                            setReason('');
                          }}
                          className="shrink-0 rounded-full px-5 py-2.5 text-sm text-latte ring-1 ring-sand hover:bg-sand"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprove(s.id)}
                          className="flex items-center gap-1.5 rounded-full bg-moss px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-moss-dark"
                        >
                          <Check size={16} /> Approve
                        </button>
                        <button
                          onClick={() => {
                            setRejectingId(s.id);
                            setReason('');
                            setError('');
                          }}
                          className="flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50"
                        >
                          <X size={16} /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {shown.length === 0 && (
            <p className="rounded-3xl bg-white/70 p-8 text-center text-latte ring-1 ring-sand">
              No {filter === 'all' ? '' : filter} submissions.
            </p>
          )}
        </div>
      </main>

      {viewer && (
        <PhotoViewer
          images={viewer.images}
          startIndex={viewer.index}
          title={viewer.title}
          onClose={() => setViewer(null)}
        />
      )}
    </div>
  );
}

export default AdminSubmissions;