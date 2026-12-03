import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Coffee,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import SaveButton from '../components/SaveButton';
import getImageUrl from '../utils/imageUrl';

const ACTIVITIES = ['study', 'work', 'conversation', 'relaxation'];
const PAGE_SIZE = 8;

const pill = (active) =>
  `rounded-full px-4 py-1.5 text-sm font-medium transition ${
    active
      ? 'bg-moss text-white shadow'
      : 'bg-white/80 text-latte ring-1 ring-sand hover:bg-white hover:text-espresso'
  }`;

function Places() {
  const [places, setPlaces] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savedIds, setSavedIds] = useState([]);

  const [params] = useSearchParams();
  const [searchInput, setSearchInput] = useState(params.get('search') || '');
  const [search, setSearch] = useState(params.get('search') || '');
  const [activity, setActivity] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    API.get('/places/tags').then((res) => setTags(res.data));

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

  useEffect(() => {
    const query = {};
    if (search) query.search = search;
    if (activity) query.activity = activity;
    if (selectedTags.length > 0) query.tags = selectedTags.join(',');

    setLoading(true);
    setPage(1);
    API.get('/places', { params: query })
      .then((res) => {
        setPlaces(res.data);
        setError('');
      })
      .catch(() => setError('Could not load places.'))
      .finally(() => setLoading(false));
  }, [search, activity, selectedTags]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
  };

  const clearSearch = () => {
    setSearchInput('');
    setSearch('');
  };

  const toggleTag = (id) =>
    setSelectedTags(
      selectedTags.includes(id) ? selectedTags.filter((t) => t !== id) : [...selectedTags, id]
    );

  const clearFilters = () => {
    clearSearch();
    setActivity('');
    setSelectedTags([]);
  };

  const hasFilters = search || activity || selectedTags.length > 0;

  const sorted = [...places].sort((a, b) =>
    sort === 'name' ? a.name.localeCompare(b.name) : 0
  );
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const visible = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const from = sorted.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, sorted.length);

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="w-full px-6 pb-16 pt-6 lg:px-10">
        {/* Hero (same size as the Home hero) */}
        <section className="relative overflow-hidden rounded-[2rem] bg-white/50 shadow-sm ring-1 ring-sand backdrop-blur-sm">
          <div
            className="absolute inset-y-0 right-0 hidden w-3/5 md:block"
            style={{
              maskImage: 'linear-gradient(to right, transparent, black 35%)',
              WebkitMaskImage: 'linear-gradient(to right, transparent, black 35%)',
            }}
          >
            <img src="/hero.jpg" alt="" className="h-full w-full object-cover" />
          </div>

          {/* Sage corner with script text */}
          <div className="pointer-events-none absolute inset-y-0 right-0 z-[5] hidden w-80 md:block">
            <svg viewBox="0 0 320 340" preserveAspectRatio="none" className="absolute inset-0 h-full w-full text-moss/80">
              <path fill="currentColor" d="M320 0 L320 340 L70 340 C40 230 130 170 190 105 C225 65 255 30 275 0 Z" />
            </svg>
            <p className="absolute bottom-10 right-8 -rotate-12 text-right font-script text-4xl leading-tight text-white">
              Let&apos;s find<br />something amazing!
            </p>
            <svg viewBox="0 0 160 14" className="absolute bottom-5 right-10 w-32 -rotate-12 text-white/80" fill="none">
              <path d="M2 10 Q50 2 100 8 T158 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>

          <div className="relative z-10 px-8 py-12 md:max-w-[55%] md:py-16">
            <h1 className="font-display text-5xl font-bold leading-tight text-espresso md:text-6xl">
              Explore Cafés
            </h1>
            <p className="mt-3 max-w-md text-latte">
              Discover cozy cafés, hidden gems, and your next favorite spot to study, work, or unwind.
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-6 flex max-w-lg items-center gap-2 rounded-full bg-white p-1.5 pl-5 shadow-sm ring-1 ring-sand"
            >
              <Search size={18} className="shrink-0 text-latte" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name, address, or description..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-latte/70"
              />
              {searchInput && (
                <button type="button" onClick={clearSearch} className="shrink-0 text-latte hover:text-espresso">
                  <X size={16} />
                </button>
              )}
              <button
                type="submit"
                className="shrink-0 rounded-full bg-moss px-5 py-2 text-sm font-semibold text-white transition hover:bg-moss-dark"
              >
                Search
              </button>
            </form>
          </div>
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
          {/* Filters sidebar */}
          <aside className="h-fit rounded-3xl bg-white/75 p-5 shadow-sm ring-1 ring-sand backdrop-blur lg:sticky lg:top-20">
            <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-semibold">
              <SlidersHorizontal size={18} /> Filters
            </h2>

            <p className="mb-2 text-sm font-semibold">Activity</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setActivity('')} className={pill(activity === '')}>Any</button>
              {ACTIVITIES.map((a) => (
                <button key={a} onClick={() => setActivity(a)} className={`${pill(activity === a)} capitalize`}>
                  {a}
                </button>
              ))}
            </div>

            <p className="mb-2 mt-5 text-sm font-semibold">Practical details</p>
            <div className="flex flex-wrap gap-2">
              {tags.map((t) => (
                <button
                  key={t.id}
                  onClick={() => toggleTag(t.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    selectedTags.includes(t.id)
                      ? 'bg-clay text-white'
                      : 'bg-white/80 text-latte ring-1 ring-sand hover:bg-white'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>

            <p className="mb-2 mt-5 text-sm font-semibold">Sort by</p>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full rounded-full bg-white px-4 py-2 text-sm ring-1 ring-sand outline-none"
            >
              <option value="newest">Newest</option>
              <option value="name">Name (A to Z)</option>
            </select>

            {hasFilters && (
              <button onClick={clearFilters} className="mt-5 text-sm font-medium text-moss hover:underline">
                Clear all filters
              </button>
            )}
          </aside>

          {/* Results */}
          <section>
            <p className="mb-4 text-sm text-latte">
              {loading ? 'Loading...' : `Showing ${from}–${to} of ${sorted.length} café${sorted.length === 1 ? '' : 's'}`}
              {search && ` for "${search}"`}
            </p>

            {error && <p className="text-red-600">{error}</p>}
            {!loading && !error && sorted.length === 0 && (
              <p className="rounded-3xl bg-white/70 p-8 text-center text-latte ring-1 ring-sand">
                No cafés match your filters.
              </p>
            )}

            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {visible.map((p) => (
                <Link
                  key={p.id}
                  to={`/places/${p.id}`}
                  className="group overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-sand transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br from-amber-200 via-orange-200 to-amber-300">
                    {p.image ? (
                      <img
                        src={getImageUrl(p.image)}
                        alt={p.name}
                        className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <Coffee size={56} className="text-white/80" strokeWidth={1.5} />
                    )}
                    <SaveButton
                      placeId={p.id}
                      saved={savedIds.includes(p.id)}
                      onChange={(isSaved) => setSaved(p.id, isSaved)}
                      className="absolute right-3 top-3 z-10"
                    />
                  </div>

                  <div className="p-5">
                    <h3 className="font-display text-xl font-semibold group-hover:text-moss">{p.name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-sm text-latte">
                      <MapPin size={14} className="shrink-0" /> {p.address}
                    </p>

                    <div className="mt-4 flex items-end justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5">
                        {p.activities?.slice(0, 2).map((a) => (
                          <span key={a} className="rounded-full bg-moss/10 px-2.5 py-1 text-xs font-medium capitalize text-moss-dark">
                            {a}
                          </span>
                        ))}
                        {p.tags?.slice(0, 1).map((t) => (
                          <span key={t.id} className="rounded-full bg-sand px-2.5 py-1 text-xs text-latte">
                            {t.name}
                          </span>
                        ))}
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-moss text-white transition group-hover:bg-moss-dark">
                        <ArrowRight size={16} />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-sand disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    onClick={() => setPage(n)}
                    className={`h-10 w-10 rounded-full text-sm font-semibold transition ${
                      n === page ? 'bg-moss text-white' : 'bg-white ring-1 ring-sand hover:bg-sand'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-sand disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default Places;