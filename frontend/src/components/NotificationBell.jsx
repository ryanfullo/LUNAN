import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import API from '../services/api';

const timeAgo = (dateString) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(dateString).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

function NotificationBell() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const boxRef = useRef(null);

  const load = () => {
    API.get('/notifications')
      .then((res) => {
        setItems(res.data.items);
        setUnread(res.data.unread);
      })
      .catch(() => {});
  };

  // Load now, then check for new ones every 30 seconds
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  // Close when the page changes
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Close when clicking outside
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const toggle = () => {
    if (!open) load();
    setOpen(!open);
  };

  const handleClick = async (n) => {
    if (!n.is_read) {
      try {
        await API.put(`/notifications/${n.id}/read`);
      } catch {
        /* ignore */
      }
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: 1 } : x)));
      setUnread((u) => Math.max(0, u - 1));
    }
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  const handleReadAll = async () => {
    try {
      await API.put('/notifications/read-all');
      setItems((prev) => prev.map((x) => ({ ...x, is_read: 1 })));
      setUnread(0);
    } catch {
      /* ignore */
    }
  };

  return (
    <div ref={boxRef} className="relative">
      <button
        onClick={toggle}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/60 text-moss-dark ring-1 ring-latte/40 transition hover:bg-white"
      >
        <Bell size={19} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-clay px-1 text-[11px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-30 overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-sand sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between border-b border-sand px-5 py-3">
            <p className="font-display text-lg font-semibold text-espresso">Notifications</p>
            {unread > 0 && (
              <button
                onClick={handleReadAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-moss hover:underline"
              >
                <CheckCheck size={14} /> Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-latte">No notifications yet.</p>
            ) : (
              <ul className="divide-y divide-sand">
                {items.map((n) => (
                  <li key={n.id}>
                    <button
                      onClick={() => handleClick(n)}
                      className={`flex w-full items-start gap-3 px-5 py-3 text-left transition hover:bg-sand/60 ${
                        n.is_read ? '' : 'bg-moss/5'
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                          n.is_read ? 'bg-transparent' : 'bg-clay'
                        }`}
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-sm ${
                            n.is_read ? 'text-latte' : 'font-medium text-espresso'
                          }`}
                        >
                          {n.message}
                        </span>
                        <span className="mt-0.5 block text-xs text-latte/80">{timeAgo(n.created_at)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;