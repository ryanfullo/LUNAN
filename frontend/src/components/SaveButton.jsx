import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import API from '../services/api';

// Heart button to save / unsave a café.
// The parent owns the `saved` state and updates it through onChange(newValue).
// variant="pill" shows text (for the detail page); variant="icon" is a round heart (for cards).
function SaveButton({ placeId, saved, onChange, variant = 'icon', className = '' }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  // Admins cannot save cafés
  const user = JSON.parse(localStorage.getItem('user'));
  if (user?.role === 'admin') return null;

  const handleClick = async (e) => {
    // The button may sit inside a card link, so do not trigger the link
    e.preventDefault();
    e.stopPropagation();

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }
    if (busy) return;

    setBusy(true);
    try {
      if (saved) {
        await API.delete(`/places/${placeId}/save`);
      } else {
        await API.post(`/places/${placeId}/save`);
      }
      if (onChange) onChange(!saved);
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(false);
    }
  };

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-pressed={saved}
        className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition disabled:opacity-60 ${
          saved
            ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200 hover:bg-rose-100'
            : 'bg-white text-latte ring-1 ring-sand hover:text-espresso'
        } ${className}`}
      >
        <Heart size={16} className={saved ? 'fill-rose-500 text-rose-500' : ''} />
        {saved ? 'Saved' : 'Save'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from saved cafés' : 'Save café'}
      className={`flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm ring-1 ring-sand transition hover:scale-105 disabled:opacity-60 ${className}`}
    >
      <Heart size={18} className={saved ? 'fill-rose-500 text-rose-500' : 'text-latte'} />
    </button>
  );
}

export default SaveButton;