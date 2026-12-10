// Membungkus controller async agar error otomatis diteruskan ke error handler.
module.exports = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
