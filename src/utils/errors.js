// Error yang pesannya aman ditampilkan ke pengguna
function userError(message) {
  const err = new Error(message);
  err.isUserError = true;
  return err;
}

module.exports = { userError };