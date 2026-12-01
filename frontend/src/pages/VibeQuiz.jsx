import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, MapPin, ArrowRight, Coffee } from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';

const ACTIVITIES = [
  { value: 'study', label: 'Study' },
  { value: 'work', label: 'Work' },
  { value: 'conversation', label: 'Chat with friends' },
  { value: 'relaxation', label: 'Relax' },
];

const NOISE_OPTIONS = [
  { value: 1, label: 'Very quiet' },
  { value: 2, label: 'Fairly quiet' },
  { value: 3, label: 'Some background noise is fine' },
  { value: 4, label: 'Lively' },
];

const pill = (active) =>
  `rounded-full px-5 py-2.5 text-sm font-medium transition ${
    active
      ? 'bg-moss text-white shadow'
      : 'bg-white text-latte ring-1 ring-sand hover:text-espresso hover:ring-moss'
  }`;

function Step({ number, title, hint, children }) {
  return (
    <div className="rounded-3xl bg-white/60 p-5 ring-1 ring-sand">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-moss text-sm font-bold text-white">
          {number}
        </span>
        <div>
          <p className="font-display text-xl font-semibold text-espresso">{title}</p>
          {hint && <p className="text-xs text-latte">{hint}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function VibeQuiz() {
  const [tags, setTags] = useState([]);
  const [activity, setActivity] = useState('study');
  const [noise, setNoise] = useState(2);
  const [tagIds, setTagIds] = useState([]);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const resultsRef = useRef(null);

  useEffect(() => {
    API.get('/places/tags').then((res) => setTags(res.data));
  }, []);

  const toggleTag = (id) => {
    setTagIds(tagIds.includes(id) ? tagIds.filter((t) => t !== id) : [...tagIds, id]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await API.post('/places/vibe-match', {
        activity,
        noise,
        tag_ids: tagIds,
      });
      setResults(res.data);
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch {
      setError('Could not get recommendations.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto max-w-3xl px-6 pb-16 pt-8">
        <div className="text-center">
          <p className="text-sm font-medium text-moss">3 quick questions</p>
          <h1 className="font-display text-5xl font-bold italic text-moss-dark">
            Vibe match quiz
          </h1>
          <p className="mx-auto mt-3 max-w-md text-latte">
            Tell us what you are in the mood for and we will rank cafés that fit your vibe.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-4 rounded-[2rem] bg-white/70 p-5 shadow-sm ring-1 ring-sand backdrop-blur md:p-7"
        >
          <Step number="1" title="What do you want to do?">
            {ACTIVITIES.map((a) => (
              <button
                type="button"
                key={a.value}
                onClick={() => setActivity(a.value)}
                className={pill(activity === a.value)}
              >
                {a.label}
              </button>
            ))}
          </Step>

          <Step number="2" title="How quiet should it be?">
            {NOISE_OPTIONS.map((n) => (
              <button
                type="button"
                key={n.value}
                onClick={() => setNoise(n.value)}
                className={pill(noise === n.value)}
              >
                {n.label}
              </button>
            ))}
          </Step>

          <Step number="3" title="What do you need?" hint="Optional. Pick as many as you like.">
            {tags.map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => toggleTag(t.id)}
                className={pill(tagIds.includes(t.id))}
              >
                {t.name}
              </button>
            ))}
          </Step>

          <button
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-moss py-3.5 text-sm font-semibold text-white transition hover:bg-moss-dark disabled:opacity-60"
          >
            <Sparkles size={18} /> {loading ? 'Finding your vibe...' : 'Find my vibe'}
          </button>

          {error && (
            <p className="rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-600 ring-1 ring-red-100">
              {error}
            </p>
          )}
        </form>

        {results && (
          <section ref={resultsRef} className="mt-10 scroll-mt-24">
            <h2 className="mb-4 font-display text-3xl font-bold text-espresso">Your matches</h2>

            {results.length === 0 && (
              <p className="rounded-3xl bg-white/70 p-8 text-center text-latte ring-1 ring-sand">
                No cafés match yet. Try changing your answers.
              </p>
            )}

            <div className="space-y-3">
              {results.map((p, i) => (
                <Link
                  key={p.id}
                  to={`/places/${p.id}`}
                  className="group flex items-center gap-4 rounded-3xl bg-white p-4 shadow-md ring-1 ring-sand transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-amber-200 via-orange-200 to-amber-300">
                    {p.image ? (
                      <img
                        src={`/places/${p.image}`}
                        alt={p.name}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : (
                      <Coffee size={28} className="text-white/80" strokeWidth={1.5} />
                    )}
                    <span className="absolute left-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-xs font-bold text-moss-dark">
                      {i + 1}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-display text-xl font-semibold text-espresso group-hover:text-moss">
                      {p.name}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-latte">
                      <MapPin size={14} className="shrink-0" />
                      {p.address || 'No address'}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-center">
                    <span className="rounded-full bg-moss/15 px-4 py-1.5 text-lg font-bold text-moss-dark">
                      {p.match}%
                    </span>
                    <span className="mt-1 text-xs text-latte">match</span>
                  </div>

                  <ArrowRight size={18} className="hidden shrink-0 text-latte sm:block" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default VibeQuiz;