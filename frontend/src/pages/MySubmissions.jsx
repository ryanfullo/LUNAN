import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Plus, Coffee, Images } from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import PhotoViewer from '../components/PhotoViewer';
import getImageUrl from '../utils/imageUrl';

const BADGE = {
  pending: 'bg-amber-100 text-amber-800 ring-amber-200',
  approved: 'bg-moss/15 text-moss-dark ring-moss/30',
  rejected: 'bg-red-50 text-red-700 ring-red-100',
};

// All photos of a suggestion, cover first. Older ones may only have the single `image`.
const photosOf = (s) => {
  if (s.status === 'rejected') return [];
  if (s.images?.length) return s.images;
  return s.image ? [s.image] : [];
};

function MySubmissions() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewer, setViewer] = useState(null); // { images, index, title } or null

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

      <main className="mx-auto max-w-4xl px-5 py-10 sm:px-6 lg:py-14">

        {/* Page Heading */}
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-bold text-espresso">
              My submissions
            </h1>
            <p className="mt-2 text-sm text-latte sm:text-base">
              Track the cafés you suggested.
            </p>
          </div>

          <Link
            to="/suggest"
            className="flex shrink-0 items-center gap-2 rounded-full bg-moss px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-moss-dark hover:shadow-md sm:px-5 sm:py-3 sm:text-base"
          >
            <Plus size={17} />
            Suggest
          </Link>
        </div>

        {/* Main Submissions Container */}
        <section className="overflow-hidden rounded-[2.25rem] border border-[#E8DECE] bg-[#FFFDFA]/90 shadow-[0_8px_30px_rgba(91,76,54,0.08)] backdrop-blur-md">

          {/* Container Header */}
          <div className="flex items-center justify-between gap-3 border-b border-sand/80 px-5 py-5 sm:px-8 sm:py-6">
            <div>
              <h2 className="font-display text-xl font-bold text-espresso sm:text-2xl">
                Your café suggestions
              </h2>
              <p className="mt-1 text-sm text-latte sm:text-base">
                Follow the progress of your submissions.
              </p>
            </div>

            {!loading && (
              <span className="shrink-0 rounded-full bg-[#F0EADD] px-3.5 py-1.5 text-xs font-semibold text-moss-dark sm:text-sm">
                {items.length} {items.length === 1 ? 'submission' : 'submissions'}
              </span>
            )}
          </div>

          {/* Submission Content */}
          <div className="space-y-5 p-4 sm:p-7">

            {loading && (
              <div className="py-14 text-center">
                <p className="text-sm text-latte sm:text-base">Loading your submissions...</p>
              </div>
            )}

            {!loading && items.length === 0 && (
              <div className="rounded-3xl border border-dashed border-[#DCCFB9] bg-[#F8F4EC]/70 px-6 py-14 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#EDE7DA] text-moss">
                  <Coffee size={26} />
                </div>

                <h3 className="font-display text-xl font-bold text-espresso sm:text-2xl">
                  No submissions yet
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm text-latte sm:text-base">
                  Found a café worth sharing? Suggest it and help others discover a new favorite.
                </p>

                <Link
                  to="/suggest"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-moss px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-moss-dark sm:text-base"
                >
                  <Plus size={17} />
                  Suggest your first café
                </Link>
              </div>
            )}

            {!loading && items.map((s) => {
              const photos = photosOf(s);

              return (
                <article
                  key={s.id}
                  className="rounded-3xl border border-[#EAE2D6] bg-white p-4 shadow-[0_2px_8px_rgba(91,76,54,0.04)] transition duration-200 hover:border-[#D8CCB9] hover:shadow-[0_5px_15px_rgba(91,76,54,0.07)] sm:p-6"
                >
                  {photos.length > 0 && (
                    <div className="relative mb-4 h-44 w-full overflow-hidden rounded-2xl sm:h-60">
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
                          className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-sm font-semibold text-espresso shadow-md transition hover:bg-white"
                        >
                          <Images size={15} /> +{photos.length - 1}
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-bold text-espresso">
                        {s.name}
                      </h3>
                      <p className="mt-1 text-sm text-latte sm:text-base">
                        {s.address || 'No address'}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold capitalize ring-1 sm:text-sm ${BADGE[s.status] || 'bg-gray-100 text-gray-700 ring-gray-200'}`}
                    >
                      {s.status}
                    </span>
                  </div>

                  {s.status === 'pending' && (
                    <div className="mt-4 rounded-2xl bg-amber-50/80 px-4 py-3.5">
                      <p className="text-sm text-amber-800 sm:text-base">
                        Your suggestion is waiting for admin review.
                      </p>
                    </div>
                  )}

                  {s.status === 'approved' && (
                    <div className="mt-4 rounded-2xl bg-moss/10 px-4 py-3.5">
                      <p className="text-sm text-moss-dark sm:text-base">
                        Approved! You earned 20 points.{' '}
                        {s.place_id && (
                          <Link
                            to={`/places/${s.place_id}`}
                            className="font-semibold underline underline-offset-2 hover:text-moss"
                          >
                            View café
                          </Link>
                        )}
                      </p>
                    </div>
                  )}

                  {s.status === 'rejected' && (
                    <div className="mt-4 rounded-2xl bg-red-50 px-4 py-3.5">
                      <p className="text-sm font-medium text-red-700 sm:text-base">
                        Reason for rejection
                      </p>
                      <p className="mt-1 text-sm text-red-600 sm:text-base">
                        {s.reject_reason || 'No reason provided.'}
                      </p>
                    </div>
                  )}

                  <p className="mt-4 text-xs text-latte/70 sm:text-sm">
                    Submitted {new Date(s.created_at).toLocaleDateString()}
                  </p>
                </article>
              );
            })}
          </div>

          {/* Container Footer */}
          {!loading && items.length > 0 && (
            <div className="border-t border-sand/80 bg-[#FAF7F1]/70 px-5 py-4 sm:px-8">
              <p className="text-center text-xs text-latte sm:text-sm">
                Thank you for helping the LUNAN community discover more cafés.
              </p>
            </div>
          )}
        </section>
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

export default MySubmissions;