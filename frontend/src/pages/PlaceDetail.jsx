import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Star,
  Volume2,
  Sun,
  Armchair,
  Wifi,
  Users,
  MessageSquare,
  Clock,
  BarChart3,
  Pencil,
  UserRound,
  Award,
  Images,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import Avatar from '../components/Avatar';
import SaveButton from '../components/SaveButton';
import getImageUrl from '../utils/imageUrl';

const FACTORS = [
  { key: 'noise', label: 'Noise level' },
  { key: 'lighting', label: 'Lighting' },
  { key: 'seating', label: 'Seating' },
  { key: 'wifi', label: 'Wi-Fi' },
];

const LEVELS = ['Empty', 'Okay', 'Busy', 'Packed'];
const LEVEL_NAMES = { 1: 'Empty', 2: 'Okay', 3: 'Busy', 4: 'Packed' };

const crowdStyles = {
  Empty: { dot: 'bg-emerald-500', note: 'Plenty of room' },
  Okay: { dot: 'bg-lime-500', note: 'Moderate crowd' },
  Busy: { dot: 'bg-amber-500', note: 'Getting full' },
  Packed: { dot: 'bg-red-500', note: 'Very crowded' },
};

const card = 'rounded-3xl bg-white/80 p-5 shadow-sm ring-1 ring-sand backdrop-blur';

const describe = (key, value) => {
  const v = Number(value);
  if (key === 'noise') return v <= 2 ? 'Quiet' : v <= 3.5 ? 'Moderate' : 'Loud';
  if (key === 'lighting') return v >= 4 ? 'Bright' : v >= 2.5 ? 'Fair' : 'Dim';
  if (key === 'seating') return v >= 4 ? 'Plenty' : v >= 2.5 ? 'Some' : 'Limited';
  return v >= 4 ? 'Good' : v >= 2.5 ? 'Okay' : 'Weak';
};

const ICONS = { noise: Volume2, lighting: Sun, seating: Armchair, wifi: Wifi };

const timeAgo = (dateString) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(dateString).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

function PlaceDetail() {
  const { id } = useParams();
  const user = JSON.parse(localStorage.getItem('user'));
  const isAdmin = user?.role === 'admin';

  const [place, setPlace] = useState(null);
  const [summary, setSummary] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [myRating, setMyRating] = useState({ noise: 3, lighting: 3, seating: 3, wifi: 3 });
  const [ratingMessage, setRatingMessage] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editText, setEditText] = useState('');
  const [crowd, setCrowd] = useState(null);
  const [crowdMessage, setCrowdMessage] = useState('');
  const [history, setHistory] = useState([]);
  const [saved, setSaved] = useState(false);
  const [lightbox, setLightbox] = useState(null); // index of the open photo, or null
  const touchStartX = useRef(null);

  const loadSummary = () => API.get(`/places/${id}/ratings`).then((res) => setSummary(res.data));
  const loadReviews = () => API.get(`/places/${id}/reviews`).then((res) => setReviews(res.data));
  const loadCrowd = () => API.get(`/places/${id}/crowd`).then((res) => setCrowd(res.data));
  const loadHistory = () => API.get(`/places/${id}/crowd/history`).then((res) => setHistory(res.data));

  useEffect(() => {
    setLightbox(null);
    API.get(`/places/${id}`)
      .then((res) => setPlace(res.data))
      .catch(() => setError('Place not found.'));
    loadSummary();
    loadReviews();
    loadCrowd();
    loadHistory();

    // Only regular users have their own rating
    if (localStorage.getItem('token') && !isAdmin) {
      API.get(`/places/${id}/ratings/me`).then((res) => {
        if (res.data) setMyRating(res.data);
      });
      // Is this café already in the user's saved list?
      API.get('/saved/ids').then((res) => setSaved(res.data.includes(Number(id))));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const formatHour = (h) => {
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12} ${suffix}`;
  };

  const chartData = history.map((row) => ({
    hour: formatHour(row.hour),
    average: Number(row.average),
    reports: row.reports,
  }));

  const handleSaveRating = async (e) => {
    e.preventDefault();
    setRatingMessage('');
    try {
      await API.post(`/places/${id}/ratings`, myRating);
      setRatingMessage('Rating saved.');
      loadSummary();
    } catch (err) {
      setRatingMessage(err.response?.data?.message || 'Could not save rating.');
    }
  };

  const handleCheckin = async (level) => {
    setCrowdMessage('');
    try {
      await API.post(`/places/${id}/checkins`, { level });
      setCrowdMessage('Thanks! Crowd report saved.');
      loadCrowd();
      loadHistory();
    } catch (err) {
      setCrowdMessage(err.response?.data?.message || 'Could not save report.');
    }
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    setReviewMessage('');
    try {
      await API.post(`/places/${id}/reviews`, { body: reviewText });
      setReviewText('');
      setReviewMessage('Review added.');
      loadReviews();
    } catch (err) {
      setReviewMessage(err.response?.data?.message || 'Could not add review.');
    }
  };

  const startEditReview = (review) => {
    setEditingReviewId(review.id);
    setEditText(review.body);
  };

  const cancelEditReview = () => {
    setEditingReviewId(null);
    setEditText('');
  };

  const handleUpdateReview = async (reviewId) => {
    setReviewMessage('');
    try {
      await API.put(`/reviews/${reviewId}`, { body: editText });
      cancelEditReview();
      setReviewMessage('Review updated.');
      loadReviews();
    } catch (err) {
      setReviewMessage(err.response?.data?.message || 'Could not update review.');
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Delete this review?')) return;
    setReviewMessage('');
    try {
      await API.delete(`/reviews/${reviewId}`);
      setReviewMessage('Review deleted.');
      loadReviews();
    } catch (err) {
      setReviewMessage(err.response?.data?.message || 'Could not delete review.');
    }
  };

  // All photos of this place, cover first. Older places may only have the single `image`.
  const images = place ? (place.images?.length ? place.images : place.image ? [place.image] : []) : [];

  const goPrev = () => setLightbox((i) => (i - 1 + images.length) % images.length);
  const goNext = () => setLightbox((i) => (i + 1) % images.length);

  // Keyboard (Esc, arrows) and no page scrolling behind the open viewer
  useEffect(() => {
    if (lightbox === null) return undefined;

    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight') setLightbox((i) => (i + 1) % images.length);
      if (e.key === 'ArrowLeft') setLightbox((i) => (i - 1 + images.length) % images.length);
    };

    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [lightbox, images.length]);

  // Swipe left or right on a phone
  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || images.length < 2) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(diff) < 50) return;
    if (diff < 0) goNext();
    else goPrev();
  };

  if (error || !place) {
    return (
      <div className="min-h-screen">
        <Backdrop />
        <Navbar />
        <p className={`p-10 ${error ? 'text-red-600' : 'text-latte'}`}>{error || 'Loading...'}</p>
      </div>
    );
  }

  const hasRatings = summary && summary.total > 0;
  const overall = hasRatings
    ? (
      (Number(summary.noise) + Number(summary.lighting) + Number(summary.seating) + Number(summary.wifi)) /
      4
    ).toFixed(1)
    : null;
  const crowdInfo = crowd && crowd.level ? crowdStyles[crowd.level] : null;

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="w-full px-6 pb-16 pt-6 lg:px-10">
        <Link
          to={isAdmin ? '/admin/places' : '/places'}
          className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-1.5 text-sm font-medium text-latte ring-1 ring-sand hover:text-espresso"
        >
          <ArrowLeft size={16} /> {isAdmin ? 'Back to manage places' : 'Back to places'}
        </Link>

        {/* ROW 1: photo + place info (About is merged in here) */}
        <section className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          {/* The cover photo fills the whole box. The + button opens the other photos. */}
          <div className="relative h-56 overflow-hidden rounded-[2rem] bg-gradient-to-br from-moss/30 to-amber-200 shadow-sm ring-1 ring-sand sm:h-64 lg:h-auto lg:min-h-[280px]">
            {images.length > 0 && (
              <button
                type="button"
                onClick={() => setLightbox(0)}
                aria-label={`View photos of ${place.name}`}
                className="absolute inset-0 h-full w-full cursor-zoom-in"
              >
                <img
                  src={getImageUrl(images[0])}
                  alt={place.name}
                  className="h-full w-full object-cover"
                />
              </button>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

            {images.length > 1 && (
              <button
                type="button"
                onClick={() => setLightbox(1)}
                aria-label={`View ${images.length - 1} more photo${images.length - 1 === 1 ? '' : 's'}`}
                className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-espresso shadow-md transition hover:bg-white"
              >
                <Images size={16} /> +{images.length - 1}
              </button>
            )}
          </div>

          <div className={card}>
            <h1 className="font-display text-3xl font-bold text-espresso md:text-4xl">{place.name}</h1>
            <p className="mt-1.5 flex items-center gap-1 text-latte">
              <MapPin size={16} className="shrink-0" /> {place.address || 'No address listed'}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <span className="flex items-center gap-1.5 font-medium">
                <Star size={18} className="fill-amber-400 text-amber-400" />
                {overall ? `${overall} (${summary.total} rating${summary.total === 1 ? '' : 's'})` : 'No ratings yet'}
              </span>
              <span className="flex items-center gap-1.5 text-latte">
                <Users size={16} />
                {crowd && crowd.level ? `${crowd.level} right now` : 'No recent crowd reports'}
              </span>
            </div>

            <p className="mt-4 text-sm text-espresso/80">
              {place.description || 'No description yet.'}
            </p>

            {(place.activities?.length > 0 || place.tags?.length > 0) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {place.activities?.map((a) => (
                  <span key={a} className="rounded-full bg-moss/10 px-3 py-1 text-xs font-medium capitalize text-moss-dark">
                    {a}
                  </span>
                ))}
                {place.tags?.map((t) => (
                  <span key={t.id} className="rounded-full bg-sand px-3 py-1 text-xs text-latte">
                    {t.name}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {place.address && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name} ${place.address}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-moss/10 px-5 py-2.5 text-sm font-medium text-moss-dark transition hover:bg-moss/20"
                >
                  <MapPin size={16} /> View on map
                </a>
              )}
              <SaveButton placeId={place.id} saved={saved} onChange={setSaved} variant="pill" />
              {isAdmin && (
                <Link
                  to={`/admin/places?edit=${place.id}`}
                  className="inline-flex items-center gap-2 rounded-full bg-moss px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-moss-dark"
                >
                  <Pencil size={16} /> Edit café details
                </Link>
              )}
              {isAdmin && place.submitted_by_username && (
                <span className="inline-flex items-center gap-1.5 text-xs text-latte">
                  <UserRound size={13} /> Submitted by {place.submitted_by_username}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* ROW 2: environmental conditions (compact) */}
        <section className="mt-5">
          {hasRatings ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {FACTORS.map((f) => {
                const Icon = ICONS[f.key];
                return (
                  <div
                    key={f.key}
                    className="flex items-center gap-3 rounded-3xl bg-moss/10 px-4 py-3 ring-1 ring-sand"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/80 text-moss">
                      <Icon size={20} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs text-latte">{f.label}</p>
                      <p className="font-semibold text-espresso">{describe(f.key, summary[f.key])}</p>
                      <p className="text-xs text-moss-dark">{summary[f.key]} / 5</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl bg-moss/10 px-5 py-3 text-sm text-latte ring-1 ring-sand">
              <span className="font-semibold text-moss-dark">No environmental ratings yet.</span>{' '}
              {isAdmin
                ? 'They will appear when users rate this place.'
                : 'Be the first to rate this place.'}
            </div>
          )}
        </section>

        {/* ROW 3: crowd status + best time (same height) */}
        <section className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.6fr]">
          <div className={`${card} flex min-w-0 flex-col`}>
            <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold">
              <Users size={18} /> Current crowd status
            </h2>

            <div className="flex flex-1 items-center">
              {crowdInfo ? (
                <div className="w-full rounded-2xl bg-moss/10 p-4 text-center">
                  <p className="flex items-center justify-center gap-2 font-display text-3xl font-bold">
                    <span className={`h-3.5 w-3.5 rounded-full ${crowdInfo.dot}`} />
                    {crowd.level}
                  </p>
                  <p className="mt-0.5 text-sm text-latte">({crowdInfo.note})</p>
                  <p className="mt-2 flex items-center justify-center gap-1 text-xs text-latte">
                    <Clock size={12} /> Last reported: {timeAgo(crowd.created_at)}
                  </p>
                </div>
              ) : (
                <div className="w-full rounded-2xl bg-moss/10 px-4 py-3 text-sm text-latte">
                  <p className="font-semibold text-moss-dark">No crowd reports</p>
                  <p>Waiting for user-submitted updates.</p>
                </div>
              )}
            </div>

            {isAdmin ? (
              <p className="mt-3 text-xs text-latte">
                Crowd reports come from users. You can monitor them here.
              </p>
            ) : user ? (
              <div className="mt-4">
                <p className="mb-2 text-sm font-semibold">How crowded is it?</p>
                <div className="flex flex-wrap gap-2">
                  {LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => handleCheckin(lvl)}
                      className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-latte ring-1 ring-sand transition hover:bg-moss hover:text-white"
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
                {crowdMessage && <p className="mt-2 text-sm text-moss">{crowdMessage}</p>}
              </div>
            ) : (
              <p className="mt-3 text-sm text-latte">
                <Link to="/login" className="font-medium text-moss underline">Log in</Link> to report the crowd level.
              </p>
            )}
          </div>

          <div className={`${card} min-w-0`}>
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
              <BarChart3 size={18} /> Best time to visit
            </h2>
            <p className="mb-3 text-sm text-latte">
              Average crowd by hour (1 = Empty, 4 = Packed). Lower bars are quieter.
            </p>
            {chartData.length === 0 ? (
              <div className="rounded-2xl bg-moss/10 px-4 py-3 text-sm text-latte">
                <p className="font-semibold text-moss-dark">Not enough data yet</p>
                <p>Not enough crowd reports to show patterns yet.</p>
              </div>
            ) : (
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <BarChart data={chartData}>
                    <XAxis dataKey="hour" />
                    <YAxis domain={[0, 4]} ticks={[1, 2, 3, 4]} width={28} />
                    <Tooltip
                      formatter={(value, name, item) => [
                        `${LEVEL_NAMES[Math.round(value)]} (${item.payload.reports} report${item.payload.reports === 1 ? '' : 's'})`,
                        'Crowd',
                      ]}
                    />
                    <Bar dataKey="average" fill="#4f6b57" radius={[6, 6, 0, 0]} maxBarSize={56} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>

        {/* ROW 4: reviews (and the user's own rating) */}
        <section
          className={`mt-5 grid items-start gap-5 ${isAdmin ? '' : 'lg:grid-cols-[1.6fr_1fr]'}`}
        >
          <div className={card}>
            <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-semibold">
              <MessageSquare size={18} /> Reviews ({reviews.length})
            </h2>

            {isAdmin ? (
              <p className="mb-4 rounded-2xl bg-moss/10 px-4 py-3 text-sm text-latte">
                You are viewing this as an admin. You can remove inappropriate reviews, but posting
                reviews is for users.
              </p>
            ) : user ? (
              <form onSubmit={handleAddReview} className="mb-5">
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Share your experience at this place..."
                  rows={3}
                  className="w-full rounded-2xl bg-white p-3 text-sm outline-none ring-1 ring-sand focus:ring-moss"
                />
                <button className="mt-2 rounded-full bg-moss px-5 py-2 text-sm font-semibold text-white transition hover:bg-moss-dark">
                  Post review
                </button>
                {reviewMessage && <p className="mt-2 text-sm text-moss">{reviewMessage}</p>}
              </form>
            ) : (
              <p className="mb-4 text-sm text-latte">
                <Link to="/login" className="font-medium text-moss underline">Log in</Link> to write a review.
              </p>
            )}

            {isAdmin && reviewMessage && <p className="mb-3 text-sm text-moss">{reviewMessage}</p>}

            {reviews.length === 0 ? (
              <div className="rounded-2xl bg-moss/10 px-4 py-3 text-sm text-latte">
                <p className="font-semibold text-moss-dark">No reviews yet</p>
                <p>
                  {isAdmin
                    ? 'Reviews submitted by users will appear here.'
                    : 'Be the first to share your experience.'}
                </p>
              </div>
            ) : (
              <div className="max-h-[420px] divide-y divide-sand overflow-y-auto pr-1">
                {reviews.map((r) => (
                  <div key={r.id} className="flex gap-3 py-4 first:pt-0">
                    <Avatar name={r.username} avatar={r.avatar} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-semibold">
                          {isAdmin ? (
                            r.username
                          ) : (
                            <Link to={`/users/${r.user_id}`} className="hover:text-moss hover:underline">
                              {r.username}
                            </Link>
                          )}
                          {r.badge && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-moss/10 px-2 py-0.5 text-xs font-medium text-moss-dark">
                              <Award size={11} /> {r.badge}
                            </span>
                          )}
                        </p>
                        <p className="shrink-0 text-xs text-latte">{timeAgo(r.created_at)}</p>
                      </div>

                      {editingReviewId === r.id ? (
                        <div className="mt-2">
                          <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            rows={3}
                            className="w-full rounded-2xl bg-white p-3 text-sm outline-none ring-1 ring-sand focus:ring-moss"
                          />
                          <div className="mt-2 flex gap-2">
                            <button
                              onClick={() => handleUpdateReview(r.id)}
                              className="rounded-full bg-moss px-4 py-1 text-sm font-semibold text-white hover:bg-moss-dark"
                            >
                              Save
                            </button>
                            <button
                              onClick={cancelEditReview}
                              className="rounded-full px-4 py-1 text-sm text-latte ring-1 ring-sand"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="mt-1 text-sm text-espresso/80">{r.body}</p>
                          {user && (user.id === r.user_id || isAdmin) && (
                            <div className="mt-2 flex gap-3 text-xs">
                              {user.id === r.user_id && !isAdmin && (
                                <button onClick={() => startEditReview(r)} className="font-medium text-moss hover:underline">
                                  Edit
                                </button>
                              )}
                              <button onClick={() => handleDeleteReview(r.id)} className="font-medium text-red-600 hover:underline">
                                Delete
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {!isAdmin && (
            <div className={card}>
              <h2 className="mb-3 font-display text-xl font-semibold">Your rating</h2>
              {user ? (
                <form onSubmit={handleSaveRating}>
                  <div className="grid grid-cols-2 gap-3">
                    {FACTORS.map((f) => (
                      <label key={f.key} className="text-sm text-latte">
                        {f.label}
                        <select
                          value={myRating[f.key]}
                          onChange={(e) => setMyRating({ ...myRating, [f.key]: Number(e.target.value) })}
                          className="mt-1 w-full rounded-full bg-white px-3 py-2 text-espresso outline-none ring-1 ring-sand"
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>{n}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-latte">For noise, 1 = very quiet and 5 = very loud.</p>
                  <button className="mt-3 rounded-full bg-moss px-5 py-2 text-sm font-semibold text-white transition hover:bg-moss-dark">
                    Save rating
                  </button>
                  {ratingMessage && <p className="mt-2 text-sm text-moss">{ratingMessage}</p>}
                </form>
              ) : (
                <p className="text-sm text-latte">
                  <Link to="/login" className="font-medium text-moss underline">Log in</Link> to rate this place.
                </p>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Photo viewer */}
      {lightbox !== null && images.length > 0 && (
        <div
          className="fixed inset-0 z-[100] flex flex-col bg-black/90"
          role="dialog"
          aria-modal="true"
          aria-label={`${place.name} photos`}
          onClick={() => setLightbox(null)}
        >
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <p className="truncate text-sm">
              {place.name} · {lightbox + 1} / {images.length}
            </p>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close photos"
              className="rounded-full bg-white/10 p-2 transition hover:bg-white/20"
            >
              <X size={20} />
            </button>
          </div>

          <div
            className="relative flex min-h-0 flex-1 items-center justify-center px-4"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={handleTouchEnd}
          >
            <img
              src={getImageUrl(images[lightbox])}
              alt={`${place.name} photo ${lightbox + 1}`}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-full object-contain"
            />

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goPrev();
                  }}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white transition hover:bg-white/30"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goNext();
                  }}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white transition hover:bg-white/30"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div
              className="flex justify-center gap-2 overflow-x-auto px-4 py-3"
              onClick={(e) => e.stopPropagation()}
            >
              {images.map((filename, index) => (
                <button
                  key={filename}
                  type="button"
                  onClick={() => setLightbox(index)}
                  aria-label={`Go to photo ${index + 1}`}
                  className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg transition ${
                    index === lightbox ? 'ring-2 ring-white' : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={getImageUrl(filename)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PlaceDetail;