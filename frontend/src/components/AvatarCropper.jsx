import { useCallback, useEffect, useState } from 'react';
import Cropper from 'react-easy-crop';
import { X, ZoomIn, ZoomOut } from 'lucide-react';

const OUTPUT_SIZE = 512;

// Draw the chosen area onto a canvas and return it as a JPG file
const cropToFile = (imageSrc, area) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error('Could not crop the photo.'));
          resolve(new File([blob], 'avatar.jpg', { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.9
      );
    };
    img.onerror = () => reject(new Error('Could not read the photo.'));
    img.src = imageSrc;
  });

// file: the image the user picked. onCancel(), onSave(croppedFile)
function AvatarCropper({ file, onCancel, onSave, saving = false }) {
  const [src, setSrc] = useState('');
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const onCropComplete = useCallback((_, pixels) => setArea(pixels), []);

  const handleSave = async () => {
    if (!area) return;
    setError('');
    try {
      const cropped = await cropToFile(src, area);
      onSave(cropped);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-[2rem] bg-white shadow-xl">
        <div className="flex items-center justify-between px-6 pt-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-espresso">Adjust your photo</h2>
            <p className="text-sm text-latte">Drag to move. Use the slider to zoom.</p>
          </div>
          <button
            onClick={onCancel}
            aria-label="Cancel"
            className="rounded-full p-2 text-latte hover:bg-sand"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative mx-6 mt-4 h-72 overflow-hidden rounded-3xl bg-espresso/90">
          {src && (
            <Cropper
              image={src}
              crop={crop}
              zoom={zoom}
              minZoom={1}
              maxZoom={4}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          )}
        </div>

        <div className="mx-6 mt-4 flex items-center gap-3">
          <ZoomOut size={18} className="shrink-0 text-latte" />
          <input
            type="range"
            min={1}
            max={4}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
            className="w-full accent-moss"
          />
          <ZoomIn size={18} className="shrink-0 text-latte" />
        </div>

        {error && <p className="mx-6 mt-3 text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 px-6 pb-6 pt-5">
          <button
            onClick={onCancel}
            disabled={saving}
            className="rounded-full px-5 py-2.5 text-sm text-latte ring-1 ring-sand hover:bg-sand disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !area}
            className="rounded-full bg-moss px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-moss-dark disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save photo'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default AvatarCropper;