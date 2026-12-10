const { param, validationResult } = require('express-validator');

const PHONE_PATTERN = /^[0-9+\-\s]{8,20}$/;
const PHONE_MESSAGE = 'Nomor HP tidak valid (8 sampai 20 digit).';

const idParam = param('id').isInt({ min: 1 });

// Mengubah hasil validasi menjadi daftar pesan, kosong jika semua valid.
const errorsOf = (req) => validationResult(req).array();

module.exports = { PHONE_PATTERN, PHONE_MESSAGE, idParam, errorsOf };
