// Unggah berkas (bukti pembayaran, foto keluhan) dengan pemeriksaan ketat:
// ukuran, jenis berkas, isi berkas (bukan hanya nama), dan nama acak di server.
// Berkas disimpan di folder uploads/ (di luar public/), jadi hanya bisa dibuka lewat route yang memeriksa hak akses.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');

const UPLOAD_ROOT = path.join(env.rootDir, 'uploads');
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB (REQ-SRS-034, 035)

const TYPES = Object.freeze({
  'image/jpeg': { ext: '.jpg', magic: Buffer.from([0xff, 0xd8, 0xff]) },
  'image/png': { ext: '.png', magic: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  'application/pdf': { ext: '.pdf', magic: Buffer.from('%PDF-') },
});
const SAFE_NAME = /^[a-f0-9]{32}\.(jpg|png|pdf)$/;

const folderPath = (folder) => path.join(UPLOAD_ROOT, folder);

// Pastikan isi berkas sesuai jenisnya (tanda pengenal di byte awal), bukan sekadar ekstensi.
function hasValidSignature(filePath, mimetype) {
  const type = TYPES[mimetype];
  if (!type) return false;
  const fd = fs.openSync(filePath, 'r');
  try {
    const head = Buffer.alloc(type.magic.length);
    fs.readSync(fd, head, 0, head.length, 0);
    return head.equals(type.magic);
  } finally {
    fs.closeSync(fd);
  }
}

function removeFile(folder, filename) {
  if (!filename || !SAFE_NAME.test(filename)) return;
  fs.promises.unlink(path.join(folderPath(folder), filename)).catch(() => {});
}

// allowedTypes: daftar mimetype yang diizinkan. Kesalahan unggah TIDAK dilempar sebagai error,
// melainkan disimpan di req.uploadError agar controller bisa menampilkannya di formulir.
function createUploader({ folder, field, allowedTypes, label }) {
  const dir = folderPath(folder);
  const message = `${label} harus berformat ${allowedTypes.map((t) => TYPES[t].ext.slice(1).toUpperCase()).join(', ')}.`;

  const upload = multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => {
        fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
      },
      filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + TYPES[file.mimetype].ext),
    }),
    limits: { fileSize: MAX_BYTES, files: 1, fields: 20, parts: 25 },
    fileFilter: (req, file, cb) => {
      if (!allowedTypes.includes(file.mimetype)) return cb(new Error('FORMAT'));
      cb(null, true);
    },
  }).single(field);

  return (req, res, next) => {
    upload(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') req.uploadError = `Ukuran ${label.toLowerCase()} maksimal 2 MB.`;
        else if (err.message === 'FORMAT') req.uploadError = message;
        else req.uploadError = `${label} tidak dapat diproses.`;
        return next();
      }
      if (req.file && !hasValidSignature(req.file.path, req.file.mimetype)) {
        removeFile(folder, req.file.filename);
        req.file = undefined;
        req.uploadError = message;
      }
      next();
    });
  };
}

// Mengirim berkas ke pengguna. Nama berkas berasal dari database dan dicek polanya (anti path traversal).
function sendUploadedFile(res, folder, filename, next) {
  if (!filename || !SAFE_NAME.test(filename)) return next();
  res.set('Cache-Control', 'private, no-store');
  res.sendFile(filename, { root: folderPath(folder), dotfiles: 'deny', headers: { 'Content-Disposition': 'inline' } }, (err) => {
    if (err) next();
  });
}

module.exports = { createUploader, removeFile, sendUploadedFile, hasValidSignature, UPLOAD_ROOT, MAX_BYTES };