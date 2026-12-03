const multer = require('multer');

const MAX_PHOTOS = 6;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, or WEBP images are allowed.'));
    }
  },
});

// Admin: upload one image
exports.uploadImage = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Image must be 3 MB or smaller.'
          : err.message;
      return res.status(400).json({ message });
    }
    next();
  });
};

// User: upload up to 6 images
const multiple = upload.fields([
  { name: 'images', maxCount: MAX_PHOTOS },
  { name: 'image', maxCount: 1 },
]);

exports.uploadImages = (req, res, next) => {
  multiple(req, res, (err) => {
    if (err) {
      let message = err.message;
      if (err.code === 'LIMIT_FILE_SIZE') {
        message = 'Each image must be 3 MB or smaller.';
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        message = `You can add up to ${MAX_PHOTOS} photos.`;
      }
      return res.status(400).json({ message });
    }

    const groups = req.files || {};
    const files = [...(groups.images || []), ...(groups.image || [])];

    if (files.length > MAX_PHOTOS) {
      return res.status(400).json({
        message: `You can add up to ${MAX_PHOTOS} photos.`,
      });
    }

    req.files = files;
    next();
  });
};
