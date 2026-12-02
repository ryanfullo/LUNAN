import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Compass, ImagePlus, Sparkles } from 'lucide-react';
import Navbar from '../components/Navbar';
import Backdrop from '../components/Backdrop';
import HiddenGems from '../components/HiddenGems';

function Home() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  const [searchInput, setSearchInput] = useState('');
  const [heroOk, setHeroOk] = useState(true);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchInput.trim();
    navigate(q ? `/places?search=${encodeURIComponent(q)}` : '/places');
  };

  return (
    <div className="min-h-screen w-full">
      <Backdrop />
      <Navbar />

      <main className="w-full px-6 pb-16 pt-6 lg:px-10">
        {/* Hero (same size as the Explore hero) */}
        <section className="relative overflow-hidden rounded-[2rem] bg-white/50 shadow-sm ring-1 ring-sand backdrop-blur-sm">
          {/* Image with fade. Put your picture at frontend/public/home-hero.jpg */}
          <div
            className="absolute inset-y-0 right-0 hidden w-3/5 md:block"
            style={{
              maskImage: 'linear-gradient(to right, transparent, black 35%)',
              WebkitMaskImage: 'linear-gradient(to right, transparent, black 35%)',
            }}
          >
            {heroOk ? (
              <img
                src="/home-hero.jpg"
                alt=""
                onError={() => setHeroOk(false)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-moss/30 via-sand to-moss/20 px-6 text-center text-latte">
                <ImagePlus size={36} strokeWidth={1.5} />
                <p className="text-sm font-medium">Hero image goes here</p>
                <p className="text-xs">Save it as frontend/public/home-hero.jpg</p>
              </div>
            )}
          </div>

          <div className="relative z-10 px-8 py-12 md:max-w-[55%] md:py-16">
            {/* Invisible copy of the Explore hero text: makes this card the exact same height as Explore */}
            <div aria-hidden="true" className="pointer-events-none invisible hidden md:block">
              <h1 className="font-display text-5xl font-bold leading-tight text-espresso md:text-6xl">
                Explore Cafés
              </h1>
              <p className="mt-3 max-w-md text-latte">
                Discover cozy cafés, hidden gems, and your next favorite spot to study, work, or unwind.
              </p>
              <div className="mt-6 flex max-w-lg items-center gap-2 p-1.5 pl-5">
                <span className="px-5 py-2 text-sm font-semibold">Search</span>
              </div>
            </div>

            {/* Real Home content */}
            <div className="md:absolute md:inset-x-8 md:inset-y-0 md:flex md:flex-col md:justify-center">
              <h1 className="font-display text-4xl font-bold leading-tight text-espresso md:text-5xl">
                Find the place that feels like you.
              </h1>
              <p className="mt-3 max-w-md text-latte">
                Discover cafés, explore hidden gems, and find your kind of place.
              </p>

              <form
                onSubmit={handleSearch}
                className="mt-5 flex max-w-lg items-center gap-2 rounded-full bg-white p-1.5 pl-5 shadow-sm ring-1 ring-sand"
              >
                <Search size={18} className="shrink-0 text-latte" />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search for cafés, places, or vibes..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-latte/70"
                />
                <button
                  type="submit"
                  className="flex shrink-0 items-center gap-2 rounded-full bg-moss px-5 py-2 text-sm font-semibold text-white transition hover:bg-moss-dark"
                >
                  Search <ArrowRight size={16} />
                </button>
              </form>

              <Link
                to="/places"
                className="mt-3 inline-flex w-fit items-center gap-2 rounded-full bg-white/80 px-6 py-2.5 text-sm font-semibold text-moss-dark ring-1 ring-moss/40 transition hover:bg-moss hover:text-white"
              >
                <Compass size={18} /> Explore cafés
              </Link>
            </div>
          </div>
        </section>

        {/* Hidden gems + share card */}
        <div
          className={`mt-10 grid gap-8 ${
            user?.role !== 'admin' ? 'lg:grid-cols-[1fr_340px]' : ''
          }`}
        >
          <HiddenGems />

          {user?.role !== 'admin' && (
            <aside className="relative h-fit overflow-hidden rounded-[2rem] bg-moss/20 p-7 ring-1 ring-moss/30 backdrop-blur-sm">
              <Sparkles size={22} className="absolute right-6 top-6 text-clay" />
              <h2 className="max-w-[12rem] font-script text-4xl leading-tight text-moss-dark">
                Have a favorite café to share?
              </h2>
              <p className="mt-3 max-w-[14rem] text-sm text-latte">
                Help others discover hidden gems too! Earn 20 points when it is approved.
              </p>
              <Link
                to="/suggest"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-moss px-6 py-3 text-sm font-semibold text-white transition hover:bg-moss-dark"
              >
                Share a Café <ArrowRight size={16} />
              </Link>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}

export default Home;