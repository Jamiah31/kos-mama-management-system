// Mengubah kata kunci pencarian menjadi pola ILIKE yang aman (tanda % dan _ dianggap huruf biasa).
function likePattern(keyword) {
  const text = String(keyword || '').trim();
  if (!text) return null;
  return `%${text.replace(/[\\%_]/g, '\\$&')}%`;
}

module.exports = { likePattern };
