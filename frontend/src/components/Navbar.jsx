import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, User, Heart, MessageSquare, LogOut } from 'lucide-react';
import API from '../services/api';
import Logo from './Logo';
import NotificationBell from './NotificationBell';
import Avatar from './Avatar';

const linkClass = ({ isActive }) =>
  `rounded-full px-4 py-1.5 text-sm font-medium transition ${isActive
    ? 'bg-moss text-white shadow-sm'
    : 'text-espresso/70 hover:bg-white/80 hover:text-espresso'
  }`;

const mobileLinkClass = ({ isActive }) =>
  `block rounded-2xl px-4 py-3 text-base font-medium transition ${isActive
    ? 'bg-moss text-white'
    : 'text-espresso hover:bg-white/80'
  }`;

const menuItem =
  'flex w-full items-center gap-3 px-5 py-3 text-left text-sm font-medium text-espresso transition hover:bg-sand/60';

// Remembers the last /auth/me result while the Navbar is re-created on each page
let meCache = null;

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user'));
  const isAdmin = user?.role === 'admin';
  // Start with the cached data, but only if it belongs to the logged-in user
  const [me, setMe] = useState(() =>
    user && meCache?.userId === user.id ? meCache.data : null
  );
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  useEffect(() => {
    if (user && !isAdmin) {
      API.get('/auth/me')
        .then((res) => {
          meCache = { userId: user.id, data: res.data };
          setMe(res.data);
        })
        .catch(() => { });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close menus whenever the page changes
  useEffect(() => {
    setOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  // Close the account dropdown when clicking outside
  useEffect(() => {
    if (!accountOpen) return;
    const handler = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [accountOpen]);

  const handleLogout = () => {
    meCache = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('tuklas-intro-done');
    setOpen(false);
    setAccountOpen(false);
    navigate('/login');
  };

  const profileLink = user ? `/users/${user.id}` : '/login';

  return (
    <nav className="sticky top-0 z-20 border-b border-latte/45 bg-[#e3d5c0] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_4px_14px_-4px_rgba(60,40,20,0.2)]">
      <div className="flex w-full items-center justify-between px-6 py-3 lg:px-10">
        <Link to={isAdmin ? '/admin' : '/'} className="flex items-center gap-2.5">
          <Logo size={36} />
          <span className="font-display text-2xl font-bold text-moss-dark">Lunan</span>
          {isAdmin && (
            <span className="rounded-full bg-moss/15 px-2.5 py-0.5 text-xs font-semibold text-moss-dark">
              Admin
            </span>
          )}
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-1 md:flex">
          {isAdmin ? (
            <>
              <NavLink to="/admin" end className={linkClass}>Dashboard</NavLink>
              <NavLink to="/admin/places" className={linkClass}>Manage places</NavLink>
              <NavLink to="/admin/submissions" className={linkClass}>Submissions</NavLink>
              <NavLink to="/admin/crowd-reports" className={linkClass}>Crowd reports</NavLink>
              <NavLink to="/admin/reviews" className={linkClass}>Reviews</NavLink>
              <NavLink to="/admin/users" className={linkClass}>Users</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/" end className={linkClass}>Home</NavLink>
              <NavLink to="/places" className={linkClass}>Explore</NavLink>
              <NavLink to="/quiz" className={linkClass}>Vibe quiz</NavLink>
              {user && (
                <>
                  <NavLink to="/suggest" className={linkClass}>Suggest</NavLink>
                  <NavLink to="/my-submissions" className={linkClass}>My submissions</NavLink>
                </>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user && me && (
            <span className="hidden rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-moss-dark ring-1 ring-latte/40 sm:inline">
              {me.points} pts{me.badge ? ` · ${me.badge}` : ''}
            </span>
          )}

          {user && <NotificationBell />}

          {/* Desktop account */}
          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <div ref={accountRef} className="relative">
                <button
                  onClick={() => setAccountOpen(!accountOpen)}
                  aria-label="Account menu"
                  aria-expanded={accountOpen}
                  className="flex rounded-full ring-2 ring-transparent transition hover:ring-moss/40"
                >
                  <Avatar name={user.username} avatar={me?.avatar} size={40} />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 top-full z-30 mt-2 w-60 overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-sand">
                    <div className="border-b border-sand px-5 py-3">
                      <p className="truncate font-semibold text-espresso">{user.username}</p>
                      {!isAdmin && me && (
                        <p className="truncate text-xs text-latte">
                          {me.points} pts{me.badge ? ` · ${me.badge}` : ''}
                        </p>
                      )}
                      {isAdmin && <p className="text-xs text-latte">Administrator</p>}
                    </div>

                    {!isAdmin && (
                      <div className="py-1">
                        <Link to={profileLink} className={menuItem}>
                          <User size={17} className="text-moss" /> My profile
                        </Link>
                        <Link to="/saved" className={menuItem}>
                          <Heart size={17} className="text-moss" /> Saved cafés
                        </Link>
                        <Link to="/my-reviews" className={menuItem}>
                          <MessageSquare size={17} className="text-moss" /> My reviews
                        </Link>
                      </div>
                    )}

                    <div className={isAdmin ? '' : 'border-t border-sand'}>
                      <button onClick={handleLogout} className={`${menuItem} text-red-600`}>
                        <LogOut size={17} /> Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-4 py-1.5 text-sm font-medium text-espresso/70 transition hover:bg-white/80 hover:text-espresso"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-moss px-4 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-moss-dark"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setOpen(!open)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/60 text-moss-dark ring-1 ring-latte/40 transition hover:bg-white md:hidden"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-latte/30 px-6 pb-5 pt-3 md:hidden">
          <div className="space-y-1">
            {isAdmin ? (
              <>
                <NavLink to="/admin" end className={mobileLinkClass}>Dashboard</NavLink>
                <NavLink to="/admin/places" className={mobileLinkClass}>Manage places</NavLink>
                <NavLink to="/admin/submissions" className={mobileLinkClass}>Submissions</NavLink>
                <NavLink to="/admin/crowd-reports" className={mobileLinkClass}>Crowd reports</NavLink>
                <NavLink to="/admin/reviews" className={mobileLinkClass}>Reviews</NavLink>
                <NavLink to="/admin/users" className={mobileLinkClass}>Users</NavLink>
              </>
            ) : (
              <>
                <NavLink to="/" end className={mobileLinkClass}>Home</NavLink>
                <NavLink to="/places" className={mobileLinkClass}>Explore</NavLink>
                <NavLink to="/quiz" className={mobileLinkClass}>Vibe quiz</NavLink>
                {user && (
                  <>
                    <NavLink to="/suggest" className={mobileLinkClass}>Suggest a place</NavLink>
                    <NavLink to="/my-submissions" className={mobileLinkClass}>My submissions</NavLink>
                    <div className="my-2 border-t border-latte/30" />
                    <NavLink to={profileLink} className={mobileLinkClass}>My profile</NavLink>
                    <NavLink to="/saved" className={mobileLinkClass}>Saved cafés</NavLink>
                    <NavLink to="/my-reviews" className={mobileLinkClass}>My reviews</NavLink>
                  </>
                )}
              </>
            )}
          </div>

          <div className="mt-4 border-t border-latte/30 pt-4">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={user.username} avatar={me?.avatar} size={40} />
                  <span className="min-w-0 text-sm text-latte">
                    <span className="block truncate font-medium text-espresso">{user.username}</span>
                    {me && (
                      <span className="block text-xs font-semibold text-moss-dark">
                        {me.points} pts{me.badge ? ` · ${me.badge}` : ''}
                      </span>
                    )}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="rounded-full border border-moss px-5 py-2 text-sm font-medium text-moss transition hover:bg-moss hover:text-white"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex gap-3">
                <Link
                  to="/login"
                  className="flex-1 rounded-full px-5 py-2.5 text-center text-sm font-medium text-moss ring-1 ring-moss/40 hover:bg-white/80"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="flex-1 rounded-full bg-moss px-5 py-2.5 text-center text-sm font-medium text-white hover:bg-moss-dark"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navbar;