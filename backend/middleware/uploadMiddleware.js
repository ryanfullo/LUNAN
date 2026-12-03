const multer = require('multer');
const path = require('path');
const fs = require('fs');

const MAX_PHOTOS = 6;

const folder = path.join(__dirname, '../../frontend/public/places');
fs.mkdirSync(folder, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, folder),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `sub-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, or WEBP images are allowed.'));
    }
  },
});

// Wrapper so upload errors come back as a normal JSON message
exports.uploadImage = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      const message =
        err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 3 MB or smaller.' : err.message;
      return res.status(400).json({ message });
    }
    next();
  });
};

// Several photos in one request (used when a user suggests a café).
// Photos come in the field "images" (up to 6). The old single field "image" still works too.
// After this runs, req.files is a plain array in the order the photos were sent (first = cover).
const multiple = upload.fields([
  { name: 'images', maxCount: MAX_PHOTOS },
  { name: 'image', maxCount: 1 },
]);

exports.uploadImages = (req, res, next) => {
  multiple(req, res, (err) => {
    if (err) {
      let message = err.message;
      if (err.code === 'LIMIT_FILE_SIZE') message = 'Each image must be 3 MB or smaller.';
      if (err.code === 'LIMIT_UNEXPECTED_FILE') message = `You can add up to ${MAX_PHOTOS} photos.`;
      return res.status(400).json({ message });
    }

    const groups = req.files || {};
    const files = [...(groups.images || []), ...(groups.image || [])];

    // Both fields used together could pass the limit, so check the total too
    if (files.length > MAX_PHOTOS) {
      files.forEach((f) => fs.unlink(path.join(folder, f.filename), () => {}));
      return res.status(400).json({ message: `You can add up to ${MAX_PHOTOS} photos.` });
    }

    req.files = files;
    next();
  });
};