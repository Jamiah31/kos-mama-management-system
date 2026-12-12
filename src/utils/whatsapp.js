// Membuat tautan WhatsApp (wa.me). Sistem tidak mengirim pesan otomatis: Admin yang menekan kirim.
// Nomor Indonesia ditulis 08xx..., sedangkan wa.me membutuhkan format internasional 628xx...
function toWhatsappNumber(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return null;
  let number = digits;
  if (digits.startsWith('62')) number = digits;
  else if (digits.startsWith('0')) number = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) number = `62${digits}`;
  return number.length >= 10 && number.length <= 15 ? number : null;
}

function whatsappLink(rawNumber, text) {
  const number = toWhatsappNumber(rawNumber);
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

module.exports = { toWhatsappNumber, whatsappLink };