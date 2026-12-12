// Mengubah nomor HP lokal (08xx) menjadi tautan WhatsApp wa.me (62xx).
function toWhatsAppUrl(number, message) {
  const digits = String(number || '').replace(/\D/g, '');
  if (!digits) return null;
  const international = digits.startsWith('62') ? digits : `62${digits.replace(/^0/, '')}`;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${international}${text}`;
}

module.exports = { toWhatsAppUrl };
