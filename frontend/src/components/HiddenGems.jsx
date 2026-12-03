import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, Coffee, Sprout } from 'lucide-react';
import API from '../services/api';
import SaveButton from './SaveButton';
import getImageUrl from '../utils/imageUrl';

// aside (optional): a box shown beside the cards, such as "Share a Café" on Home
function HiddenGems({ aside }) {
  const [gems, setGems] = useState([]);
  const [savedIds, setSavedIds] = useState([]);

  useEffect(() => {
    API.get('/places/hidden-gems').then((res) => setGems(res.data));

    // Which cafés has this user already saved? (regular users only)
    const user = JSON.parse(localStorage.getItem('user'));
    if (localStorage.getItem('token') && user?.role !== 'admin') {
      API.get('/saved/ids')
        .then((res) => setSavedIds(res.data))
        .catch(() => {});
    }
  }, []);

  const setSaved = (placeId, isSaved) =>
    setSavedIds((ids) =>
      isSaved ? [...ids.filter((x) => x !== placeId), placeId] : ids.filter((x) => x !== placeId)
    );

  // No gems: still show the side box
  if (gems.length === 0) {
    return aside ? <div className="max-w-sm">{aside}</div> : null;
  }

  // Beside a side box, 1 or 2 cards use two wide columns
  const columns = aside && gems.length < 3 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3';

  return (
    <section>
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-moss/15 text-moss">
          <Sprout size={22} />
        </span>
        <div>
          <h2 className="font-display text-3xl font-bold text-espresso">Hidden gems</h2>
          <p className="text-sm text-latte">
            Highly rated cafés that few people have reviewed yet.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-5 lg:flex-row">
        <div className={`grid min-w-0 flex-1 gap-5 ${columns}`}>
          {gems.map((p) => (
            <Link
              key={p.id}
              to={`/places/${p.id}`}
              className="group overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-sand transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div
                className={`relative flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br from-amber-200 via-orange-200 to-amber-300 ${
                  aside ? 'lg:h-52' : ''
                }`}
              >
                {p.image ? (
                  <img
                    src={getImageUrl(p.image)}
                    alt={p.name}
                    className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <Coffee size={48} className="text-white/80" strokeWidth={1.5} />
                )}

                <SaveButton
                  placeId={p.id}
                  saved={savedIds.includes(p.id)}
                  onChange={(isSaved) => setSaved(p.id, isSaved)}
                  className="absolute left-3 top-3 z-10"
                />

                {p.avg_rating && (
                  <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-sm font-semibold text-espresso">
                    <Star size={14} className="fill-amber-400 text-amber-400" />
                    {p.avg_rating}
                  </span>
                )}
              </div>

              <div className="p-5">
                <h3 className="font-display text-xl font-semibold group-hover:text-moss">
                  {p.name}
                </h3>
                <p className="mt-1 flex items-center gap-1 text-sm text-latte">
                  <MapPin size={14} className="shrink-0" /> {p.address}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.activities?.slice(0, 2).map((a) => (
                    <span
                      key={a}
                      className="rounded-full bg-moss/10 px-2.5 py-1 text-xs font-medium capitalize text-moss-dark"
                    >
                      {a}
                    </span>
                  ))}
                  {p.tags?.slice(0, 2).map((t) => (
                    <span key={t.id} className="rounded-full bg-sand px-2.5 py-1 text-xs text-latte">
                      {t.name}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Same height as the cards for one row; stays compact when there are many rows */}
        {aside && (
          <div className={`flex lg:w-[340px] lg:shrink-0 ${gems.length > 3 ? 'lg:self-start' : ''}`}>
            {aside}
          </div>
        )}
      </div>
    </section>
  );
}

export default HiddenGems;