const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Avatars live in their own folder, separate from café photos
const folder = path.join(__dirname, '../../frontend/public/avatars');
fs.mkdirSync(folder, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, folder),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `avatar-${req.user.id}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, or WEBP images are allowed.'));
    }
  },
});

// Wrapper so upload errors come back as a normal JSON message.
// Must run after requireAuth (it uses req.user.id for the filename).
exports.uploadAvatar = (req, res, next) => {
  upload.single('avatar')(req, res, (err) => {
    if (err) {
      const message =
        err.code === 'LIMIT_FILE_SIZE' ? 'Photo must be 2 MB or smaller.' : err.message;
      return res.status(400).json({ message });
    }
    next();
  });
};

exports.avatarFolder = folder;