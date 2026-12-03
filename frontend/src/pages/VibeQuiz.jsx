import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  MapPin,
  ArrowRight,
  ArrowLeft,
  Coffee,
  BookOpen,
  Laptop,
  MessageCircle,
  Leaf,
  VolumeX,
  Volume1,
  Volume2,
  Music,
  Sun,
  Lamp,
  Sofa,
  Maximize,
  RotateCcw,
} from 'lucide-react';
import API from '../services/api';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import getImageUrl from '../utils/imageUrl';

const TOTAL = 5;

const ACTIVITIES = [
  { value: 'study', label: 'Study', hint: 'Books, notes, deep focus', icon: BookOpen },
  { value: 'work', label: 'Work', hint: 'Laptop open, tasks to finish', icon: Laptop },
  { value: 'conversation', label: 'Chat with friends', hint: 'Catching up over coffee', icon: MessageCircle },
  { value: 'relaxation', label: 'Relax', hint: 'Slow down and breathe', icon: Leaf },
];

const NOISE_OPTIONS = [
  { value: 1, label: 'Pin-drop quiet', hint: 'Library-level silence', icon: VolumeX },
  { value: 2, label: 'Soft murmur', hint: 'Calm, with gentle background music', icon: Volume1 },
  { value: 3, label: 'Easygoing buzz', hint: 'Some background noise is fine', icon: Music },
  { value: 4, label: 'Lively energy', hint: 'The more life, the better', icon: Volume2 },
];

const LIGHT_OPTIONS = [
  { value: 'bright', label: 'Bright and airy', hint: 'Big windows, natural light', icon: Sun },
  { value: 'warm', label: 'Warm and cozy', hint: 'Soft, dim, golden glow', icon: Lamp },
];

const SEAT_OPTIONS = [
  { value: 'sofa', label: 'A comfy sofa', hint: 'Sink in and stay a while', icon: Sofa },
  { value: 'table', label: 'A spacious table', hint: 'Room to spread everything out', icon: Maximize },
];

const QUESTIONS = [
  { title: 'What is the plan today?', hint: 'Pick the one that fits best.' },
  { title: 'What is your perfect sound?', hint: 'How loud should the café be?' },
  { title: 'What kind of light do you like?', hint: 'Set the mood.' },
  { title: 'Where do you feel most comfortable?', hint: 'Your ideal spot to sit.' },
  { title: 'What can you not go without?', hint: 'Optional. Pick as many as you like.' },
];

// Fun personality title, based on the sound and light answers
const personalityTitle = (noise, light) => {
  const quiet = noise <= 2;
  if (quiet && light === 'warm') return 'The Cozy Bookworm';
  if (quiet && light === 'bright') return 'The Calm Daydreamer';
  if (!quiet && light === 'warm') return 'The Social Night Owl';
  return 'The Sunny Socializer';
};

const pill = (active) =>
  `rounded-full px-5 py-2.5 text-sm font-medium transition ${
    active
      ? 'bg-moss text-white shadow'
      : 'bg-white text-latte ring-1 ring-sand hover:text-espresso hover:ring-moss'
  }`;

function Choice({ option, active, onClick }) {
  const Icon = option.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-4 rounded-3xl p-4 text-left ring-1 transition sm:p-5 ${
        active
          ? 'bg-moss/10 ring-2 ring-moss shadow-sm'
          : 'bg-white ring-sand hover:-translate-y-0.5 hover:ring-moss hover:shadow-sm'
      }`}
    >
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition ${
          active ? 'bg-moss text-white' : 'bg-moss/10 text-moss'
        }`}
      >
        <Icon size={22} />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-lg font-semibold text-espresso">{option.label}</span>
        <span className="block text-sm text-latte">{option.hint}</span>
      </span>
    </button>
  );
}

function VibeQuiz() {
  const [tags, setTags] = useState([]);
  const [step, setStep] = useState(0);
  const [activity, setActivity] = useState(null);
  const [noise, setNoise] = useState(null);
  const [light, setLight] = useState(null);
  const [seat, setSeat] = useState(null);
  const [tagIds, setTagIds] = useState([]);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    API.get('/places/tags').then((res) => setTags(res.data));
  }, []);

  const toggleTag = (id) => {
    setTagIds(tagIds.includes(id) ? tagIds.filter((t) => t !== id) : [...tagIds, id]);
  };

  // Can the user move on from this step?
  const answered = [activity, noise, light, seat, true][step] !== null;

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await API.post('/places/vibe-match', {
        activity,
        noise,
        tag_ids: tagIds,
      });
      setResults(res.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setError('Could not get recommendations.');
    } finally {
      setLoading(false);
    }
  };

  const next = () => {
    if (!answered) return;
    if (step < TOTAL - 1) setStep(step + 1);
    else submit();
  };

  const retake = () => {
    setResults(null);
    setStep(0);
    setActivity(null);
    setNoise(null);
    setLight(null);
    setSeat(null);
    setTagIds([]);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activityLabel = ACTIVITIES.find((a) => a.value === activity)?.label;
  const noiseLabel = NOISE_OPTIONS.find((n) => n.value === noise)?.label;
  const lightLabel = LIGHT_OPTIONS.find((l) => l.value === light)?.label;
  const seatLabel = SEAT_OPTIONS.find((s) => s.value === seat)?.label;

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="mx-auto max-w-3xl px-6 pb-16 pt-8">
        <div className="text-center">
          <p className="text-sm font-medium text-moss">
            {results ? 'Your result' : `${TOTAL} quick questions`}
          </p>
          <h1 className="font-display text-5xl font-bold italic text-moss-dark">Vibe match quiz</h1>
          {!results && (
            <p className="mx-auto mt-3 max-w-md text-latte">
              Answer a few questions about your style and we will rank cafés that fit your vibe.
            </p>
          )}
        </div>

        {/* QUIZ */}
        {!results && (
          <section className="mt-8 rounded-[2rem] bg-white/70 p-5 shadow-sm ring-1 ring-sand backdrop-blur md:p-8">
            {/* Progress */}
            <div className="mb-6">
              <div className="mb-2 flex items-center justify-between text-sm text-latte">
                <span className="font-medium text-espresso">
                  Question {step + 1} of {TOTAL}
                </span>
                <span>{Math.round(((step + 1) / TOTAL) * 100)}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-sand">
                <div
                  className="h-full rounded-full bg-moss transition-all duration-300"
                  style={{ width: `${((step + 1) / TOTAL) * 100}%` }}
                />
              </div>
            </div>

            <h2 className="font-display text-3xl font-bold text-espresso">{QUESTIONS[step].title}</h2>
            <p className="mb-5 mt-1 text-sm text-latte">{QUESTIONS[step].hint}</p>

            {step === 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {ACTIVITIES.map((a) => (
                  <Choice key={a.value} option={a} active={activity === a.value} onClick={() => setActivity(a.value)} />
                ))}
              </div>
            )}

            {step === 1 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {NOISE_OPTIONS.map((n) => (
                  <Choice key={n.value} option={n} active={noise === n.value} onClick={() => setNoise(n.value)} />
                ))}
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {LIGHT_OPTIONS.map((l) => (
                  <Choice key={l.value} option={l} active={light === l.value} onClick={() => setLight(l.value)} />
                ))}
              </div>
            )}

            {step === 3 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {SEAT_OPTIONS.map((s) => (
                  <Choice key={s.value} option={s} active={seat === s.value} onClick={() => setSeat(s.value)} />
                ))}
              </div>
            )}

            {step === 4 && (
              <div className="flex flex-wrap gap-2">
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
              </div>
            )}

            {error && (
              <p className="mt-5 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-600 ring-1 ring-red-100">
                {error}
              </p>
            )}

            {/* Back / Next */}
            <div className="mt-8 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                disabled={step === 0}
                className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-latte ring-1 ring-sand transition hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft size={16} /> Back
              </button>

              <button
                type="button"
                onClick={next}
                disabled={!answered || loading}
                className="inline-flex items-center gap-2 rounded-full bg-moss px-6 py-3 text-sm font-semibold text-white transition hover:bg-moss-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {step === TOTAL - 1 ? (
                  <>
                    <Sparkles size={16} /> {loading ? 'Finding your vibe...' : 'Find my vibe'}
                  </>
                ) : (
                  <>
                    Next <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </section>
        )}

        {/* RESULTS */}
        {results && (
          <section className="mt-8">
            {/* Your vibe */}
            <div className="rounded-[2rem] bg-white/80 p-6 text-center shadow-sm ring-1 ring-sand backdrop-blur md:p-8">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-moss text-white">
                <Sparkles size={22} />
              </span>
              <p className="mt-3 text-sm text-latte">Your café personality</p>
              <h2 className="font-display text-4xl font-bold text-moss-dark">
                {personalityTitle(noise, light)}
              </h2>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {[activityLabel, noiseLabel, lightLabel, seatLabel].map((label) => (
                  <span key={label} className="rounded-full bg-moss/10 px-3.5 py-1.5 text-sm font-medium text-moss-dark">
                    {label}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={retake}
                className="mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-latte ring-1 ring-sand transition hover:bg-sand"
              >
                <RotateCcw size={15} /> Retake quiz
              </button>
            </div>

            <h2 className="mb-4 mt-10 font-display text-3xl font-bold text-espresso">Your matches</h2>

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
                        src={getImageUrl(p.image)}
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