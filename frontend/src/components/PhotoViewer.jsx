import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import getImageUrl from '../utils/imageUrl';

// images: list of filenames in /public/places
function PhotoViewer({ images = [], startIndex = 0, title = '', onClose }) {
  const total = images.length;
  const [index, setIndex] = useState(startIndex);
  const touchStartX = useRef(null);

  const prev = useCallback(() => setIndex((i) => (i - 1 + total) % total), [total]);
  const next = useCallback(() => setIndex((i) => (i + 1) % total), [total]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, prev, next]);

  if (total === 0) return null;

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || total < 2) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (diff > 50) prev();
    if (diff < -50) next();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ? `Photos of ${title}` : 'Photos'}
      className="fixed inset-0 z-[100] flex flex-col bg-black/90"
      onClick={onClose}
    >
      {/* Top bar */}
      <div
        className="flex items-center justify-between gap-3 px-4 py-3 text-white sm:px-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          {title && <p className="truncate font-display text-lg font-semibold">{title}</p>}
          <p className="text-sm text-white/70">
            {index + 1} / {total}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-full bg-white/10 p-2 transition hover:bg-white/20"
        >
          <X size={20} />
        </button>
      </div>

      {/* Main photo */}
      <div
        className="relative flex flex-1 items-center justify-center px-2 sm:px-16"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {total > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
            aria-label="Previous photo"
            className="absolute left-2 z-10 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/25 sm:left-4"
          >
            <ChevronLeft size={24} />
          </button>
        )}

        <img
          src={getImageUrl(images[index])}
          alt={title ? `${title}, photo ${index + 1}` : `Photo ${index + 1}`}
          onClick={(e) => e.stopPropagation()}
          className="max-h-full max-w-full select-none rounded-xl object-contain"
          draggable={false}
        />

        {total > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            aria-label="Next photo"
            className="absolute right-2 z-10 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/25 sm:right-4"
          >
            <ChevronRight size={24} />
          </button>
        )}
      </div>

      {/* Thumbnails */}
      {total > 1 && (
        <div
          className="flex justify-center gap-2 overflow-x-auto px-4 py-4"
          onClick={(e) => e.stopPropagation()}
        >
          {images.map((file, i) => (
            <button
              key={`${file}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1}`}
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg ring-2 transition sm:h-16 sm:w-16 ${
                i === index ? 'ring-white' : 'opacity-60 ring-transparent hover:opacity-100'
              }`}
            >
              <img src={getImageUrl(file)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default PhotoViewer;