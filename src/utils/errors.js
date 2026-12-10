// Error yang pesannya aman ditampilkan ke pengguna. Error lain dianggap kesalahan server.
class AppError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.isUserError = true;
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Data tidak ditemukan.') {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

class ForbiddenError extends AppError {
  constructor(message = 'Anda tidak memiliki hak akses ke halaman ini.') {
    super(message, 403);
    this.name = 'ForbiddenError';
  }
}

module.exports = { AppError, NotFoundError, ForbiddenError };
