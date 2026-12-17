// Interaksi shell aplikasi (drawer mobile, bottom sheet penghuni, dan toggle kata sandi).
(function () {
  var toggles = Array.prototype.slice.call(document.querySelectorAll('[data-pw-toggle]'));
  toggles.forEach(function (button) {
    button.addEventListener('click', function () {
      var wrap = button.closest('.pw-field');
      var input = wrap && wrap.querySelector('input');
      if (!input) return;
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      wrap.classList.toggle('is-visible', show);
      button.setAttribute('aria-pressed', String(show));
      button.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    });
  });

  var shell = document.querySelector('.app');
  if (!shell) return;

  var menuToggles = Array.prototype.slice.call(shell.querySelectorAll('[data-mobile-menu-toggle]'));
  var sheetToggles = Array.prototype.slice.call(shell.querySelectorAll('[data-mobile-sheet-toggle]'));
  var dismissers = Array.prototype.slice.call(shell.querySelectorAll('[data-menu-dismiss]'));
  var menu = shell.querySelector('[data-mobile-menu]');
  var sheet = shell.querySelector('[data-mobile-sheet]');

  function setSheetOpen(open) {
    if (!sheet) return;
    shell.classList.toggle('sheet-open', open);
    sheetToggles.forEach(function (btn) { btn.setAttribute('aria-expanded', String(open)); });
    sheet.setAttribute('aria-hidden', String(!open));
    sheet.inert = !open;
    document.body.classList.toggle('menu-lock', open || shell.classList.contains('menu-open'));
  }

  function setMenuOpen(open) {
    if (open) setSheetOpen(false);
    shell.classList.toggle('menu-open', open);
    menuToggles.forEach(function (btn) {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    });
    if (menu) {
      var closedOnMobile = !open && window.matchMedia('(max-width: 900px)').matches;
      menu.setAttribute('aria-hidden', String(closedOnMobile));
      menu.inert = closedOnMobile;
    }
    document.body.classList.toggle('menu-lock', open || shell.classList.contains('sheet-open'));
  }

  menuToggles.forEach(function (btn) {
    btn.addEventListener('click', function () { setMenuOpen(!shell.classList.contains('menu-open')); });
  });
  sheetToggles.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = !shell.classList.contains('sheet-open');
      if (next) setMenuOpen(false);
      setSheetOpen(next);
    });
  });
  dismissers.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setMenuOpen(false);
      setSheetOpen(false);
    });
  });
  if (menu) {
    menu.querySelectorAll('a.nav').forEach(function (link) {
      link.addEventListener('click', function () { setMenuOpen(false); });
    });
  }
  if (sheet) {
    sheet.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setSheetOpen(false); });
    });
  }
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      if (shell.classList.contains('menu-open')) setMenuOpen(false);
      if (shell.classList.contains('sheet-open')) setSheetOpen(false);
    }
  });
  window.addEventListener('resize', function () {
    if (!window.matchMedia('(max-width: 900px)').matches) {
      setMenuOpen(false);
      setSheetOpen(false);
    }
  });
  setMenuOpen(false);
  setSheetOpen(false);
})();
