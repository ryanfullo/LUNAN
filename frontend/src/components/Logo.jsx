import { useState } from 'react';
import { ImageIcon } from 'lucide-react';

function Logo({ size = 40, className = '' }) {
  const [missing, setMissing] = useState(false);

  if (missing) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-moss/50 bg-white/60 text-moss/60 ${className}`}
        title="Add your logo at frontend/public/logo.png"
      >
        <ImageIcon size={size * 0.5} />
      </div>
    );
  }

  return (
    <img
      src="/logo.png"
      alt="Lunan logo"
      onError={() => setMissing(true)}
      style={{ width: size, height: size }}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}

export default Logo;