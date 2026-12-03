import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Star,
  MessageSquare,
  Users,
  MapPin,
  CalendarDays,
  Coffee,
  ArrowRight,
  Camera,
  Trash2,
} from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import Avatar from '../components/Avatar';
import AvatarCropper from '../components/AvatarCropper';
import getImageUrl from '../utils/imageUrl';

// One big card that holds the whole profile
const shell = 'rounded-3xl bg-white/85 p-7 shadow-sm ring-1 ring-sand backdrop-blur sm:p-10';
// Light divider between the sections inside the card
const section = 'mt-8 border-t border-sand pt-8';

const STATS = [
  { key: 'approved_suggestions', label: 'Cafés suggested', icon: MapPin },
  { key: 'reviews', label: 'Reviews', icon: MessageSquare },
  { key: 'ratings', label: 'Ratings', icon: Star },
  { key: 'crowd_reports', label: 'Crowd reports', icon: Users },
];

function UserProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const viewer = JSON.parse(localStorage.getItem('user'));
  const isAdmin = viewer?.role === 'admin';
  const isMe = Boolean(viewer) && !isAdmin && String(viewer.id) === String(id);

  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [pickedFile, setPickedFile] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    setProfile(null);
    setError('');
    setMessage('');
    setPhotoError('');
    API.get(`/users/${id}`)
      .then((res) => setProfile(res.data))
      .catch(() => setError('This profile could not be found.'));
  }, [id]);

  const joined = profile
    ? new Date(profile.joined).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })
    : '';

  // Bumalik sa pinanggalingan; kung wala (bagong tab), gamitin ang fallback
  const goBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate(isAdmin ? '/admin/users' : '/places');
  };

  // Step 1: the user picks a file -> open the cropper
  const handlePhoto = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;

    setMessage('');
    setPhotoError('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Please choose a JPG, PNG, or WEBP image.');
      return;
    }
    setPickedFile(file);
  };

  // Step 2: the user saved the crop -> upload the cropped photo
  const handleCropSave = async (cropped) => {
    setUploading(true);
    setPhotoError('');
    try {
      const data = new FormData();
      data.append('avatar', cropped);
      const res = await API.put('/users/me/avatar', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfile((p) => ({ ...p, avatar: res.data.avatar }));
      setMessage('Photo updated.');
      setPickedFile(null);
    } catch (err) {
      setPhotoError(err.response?.data?.message || 'Could not upload the photo.');
      setPickedFile(null);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    if (!window.confirm('Remove your profile photo?')) return;
    setMessage('');
    setPhotoError('');
    try {
      await API.delete('/users/me/avatar');
      setProfile((p) => ({ ...p, avatar: null }));
      setMessage('Photo removed.');
    } catch (err) {
      setPhotoError(err.response?.data?.message || 'Could not remove the photo.');
    }
  };

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto max-w-5xl px-6 pb-16 pt-6">
        <button
          type="button"
          onClick={goBack}
          className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-1.5 text-sm font-medium text-latte ring-1 ring-sand hover:text-espresso"
        >
          <ArrowLeft size={16} /> Back
        </button>

        {error && <p className="rounded-3xl bg-white/70 p-8 text-center text-latte ring-1 ring-sand">{error}</p>}
        {!profile && !error && <p className="text-latte">Loading...</p>}

        {profile && (
          <div className={shell}>
            {/* Header (unchanged) */}
            <section className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              <Avatar name={profile.username} avatar={profile.avatar} size={96} />

              <div className="min-w-0 flex-1">
                <h1 className="font-display text-3xl font-bold text-espresso">
                  {profile.username}
                  {isMe && <span className="ml-2 text-sm font-medium text-moss">(you)</span>}
                </h1>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  {profile.badge && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-moss/10 px-3 py-1 text-sm font-medium text-moss-dark">
                      <Award size={14} /> {profile.badge}
                    </span>
                  )}
                  <span className="rounded-full bg-sand px-3 py-1 text-sm font-semibold text-moss-dark">
                    {profile.points} pts
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm text-latte">
                    <CalendarDays size={14} /> Joined {joined}
                  </span>
                </div>

                {isMe && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhoto}
                      className="hidden"
                    />
                    <button
                      onClick={() => fileRef.current?.click()}
                      disabled={uploading}
                      className="inline-flex items-center gap-1.5 rounded-full bg-moss px-4 py-2 text-sm font-semibold text-white transition hover:bg-moss-dark disabled:opacity-60"
                    >
                      <Camera size={15} /> {uploading ? 'Uploading...' : 'Change photo'}
                    </button>
                    {profile.avatar && (
                      <button
                        onClick={handleRemove}
                        className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    )}
                  </div>
                )}
                {isMe && message && <p className="mt-2 text-sm text-moss-dark">{message}</p>}
                {isMe && photoError && <p className="mt-2 text-sm text-red-600">{photoError}</p>}
                {isMe && (
                  <p className="mt-1 text-xs text-latte/80">
                    JPG, PNG, or WEBP. You can adjust the crop after choosing.
                  </p>
                )}
              </div>
            </section>

            {/* Stats */}
            <section className={`${section} grid grid-cols-2 gap-4 sm:grid-cols-4`}>
              {STATS.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.key} className="rounded-2xl bg-moss/5 p-5 ring-1 ring-sand/70">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-moss/15 text-moss">
                      <Icon size={20} />
                    </span>
                    <p className="mt-3 text-sm text-latte">{s.label}</p>
                    <p className="font-display text-4xl font-bold text-moss-dark">{profile.stats[s.key]}</p>
                  </div>
                );
              })}
            </section>

            {/* Badges */}
            <section className={section}>
              <h2 className="mb-4 font-display text-2xl font-semibold">Badges earned</h2>
              <div className="flex flex-wrap gap-2.5">
                {profile.earned_badges.length === 0 && (
                  <p className="text-base text-latte">No badges yet. Keep contributing!</p>
                )}
                {[...profile.earned_badges].reverse().map((b) => (
                  <span
                    key={b}
                    className="inline-flex items-center gap-2 rounded-full bg-moss/10 px-4 py-2 text-base font-medium text-moss-dark"
                  >
                    <Award size={16} /> {b}
                  </span>
                ))}
              </div>
            </section>

            {/* Cafés suggested */}
            <section className={section}>
              <h2 className="font-display text-2xl font-semibold">
                Cafés suggested ({profile.submitted_cafes.length})
              </h2>
              <p className="mb-5 mt-1 text-base text-latte">
                Approved cafés that {profile.username} shared with the community.
              </p>

              {profile.submitted_cafes.length === 0 ? (
                <p className="rounded-2xl bg-moss/10 px-5 py-4 text-base text-latte">
                  No approved café suggestions yet.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {profile.submitted_cafes.map((c) => (
                    <Link
                      key={c.id}
                      to={`/places/${c.id}`}
                      className="group flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-sand transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-amber-200 via-orange-200 to-amber-300">
                        {c.image ? (
                          <img src={getImageUrl(c.image)} alt={c.name} className="h-full w-full object-cover" />
                        ) : (
                          <Coffee size={26} className="text-white/80" strokeWidth={1.5} />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-xl font-semibold text-espresso group-hover:text-moss">
                          {c.name}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-latte">
                          <MapPin size={14} className="shrink-0" /> {c.address || 'No address'}
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-moss text-white transition group-hover:bg-moss-dark">
                        <ArrowRight size={16} />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {pickedFile && (
          <AvatarCropper
            file={pickedFile}
            saving={uploading}
            onCancel={() => setPickedFile(null)}
            onSave={handleCropSave}
          />
        )}
      </main>
    </div>
  );
}

export default UserProfile;