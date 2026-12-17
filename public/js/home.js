// Animasi dan menu mobile halaman publik: Lenis, GSAP + ScrollTrigger, dan Motion.
(function () {
  var homeEl = document.querySelector('.home');
  var header = document.getElementById('hd');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function updateHeader() {
    if (header) header.classList.toggle('solid', window.scrollY > 40);
  }
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  // Menu drawer mobile halaman publik
  if (homeEl) {
    var pubToggle = homeEl.querySelector('[data-public-menu-toggle]');
    var pubDrawer = homeEl.querySelector('[data-public-menu]');
    var pubDismiss = Array.prototype.slice.call(homeEl.querySelectorAll('[data-public-menu-dismiss]'));

    function setPublicMenu(open) {
      homeEl.classList.toggle('public-menu-open', open);
      if (pubToggle) {
        pubToggle.setAttribute('aria-expanded', String(open));
        pubToggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
      }
      if (pubDrawer) {
        var closedOnMobile = !open && window.matchMedia('(max-width: 900px)').matches;
        pubDrawer.setAttribute('aria-hidden', String(closedOnMobile));
        pubDrawer.inert = closedOnMobile;
      }
      document.body.classList.toggle('menu-lock', open);
    }

    if (pubToggle) {
      pubToggle.addEventListener('click', function () {
        setPublicMenu(!homeEl.classList.contains('public-menu-open'));
      });
    }
    pubDismiss.forEach(function (btn) {
      btn.addEventListener('click', function () { setPublicMenu(false); });
    });
    if (pubDrawer) {
      pubDrawer.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () { setPublicMenu(false); });
      });
    }
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && homeEl.classList.contains('public-menu-open')) setPublicMenu(false);
    });
    window.addEventListener('resize', function () {
      if (!window.matchMedia('(max-width: 900px)').matches) setPublicMenu(false);
    });
    setPublicMenu(false);
  }

  if (reduce) return;

  function splitWords(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 3) {
        var fragment = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part.trim()) { fragment.append(part); return; }
          var word = document.createElement('span');
          word.className = 'w';
          word.innerHTML = '<span class="wi"></span>';
          word.firstChild.textContent = part;
          fragment.append(word);
        });
        child.replaceWith(fragment);
      } else if (child.nodeType === 1) {
        splitWords(child);
      }
    });
  }

  try {
    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      var lenis;

      if (window.Lenis) {
        lenis = new Lenis({ lerp: 0.1 });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
        gsap.ticker.lagSmoothing(0);
      }

      document.querySelectorAll('[data-split]').forEach(splitWords);
      gsap.set('.rv', { opacity: 0, y: 28 });

      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.wi', { yPercent: 110, duration: 0.9, stagger: 0.08 })
        .from('.hm-hero .fade', { y: 20, opacity: 0, duration: 0.75, stagger: 0.1 }, '-=0.55');

      gsap.to('.hm-hero-bg', {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: { trigger: '.hm-hero', start: 'top top', end: 'bottom top', scrub: true },
      });

      ScrollTrigger.batch('.rv', {
        start: 'top 88%',
        once: true,
        onEnter: function (items) {
          gsap.to(items, { y: 0, opacity: 1, duration: 0.8, stagger: 0.09, ease: 'power3.out' });
        },
      });

      document.querySelectorAll('[data-count]').forEach(function (el) {
        var target = Number(el.dataset.count);
        var counter = { n: 0 };
        ScrollTrigger.create({
          trigger: el,
          start: 'top 92%',
          once: true,
          onEnter: function () {
            gsap.to(counter, {
              n: target,
              duration: 1.4,
              ease: 'power2.out',
              onUpdate: function () { el.textContent = Math.round(counter.n); },
            });
          },
        });
      });

      gsap.fromTo(
        '.reveal-img',
        { clipPath: 'inset(0 100% 0 0)', scale: 1.06 },
        {
          clipPath: 'inset(0 0% 0 0)',
          scale: 1,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: '.hm-room-showcase', start: 'top 80%', once: true },
        }
      );

      document.querySelectorAll('a[href^="#"]').forEach(function (link) {
        link.addEventListener('click', function (event) {
          var target = document.querySelector(link.getAttribute('href'));
          if (target && lenis) {
            event.preventDefault();
            lenis.scrollTo(target, { offset: -70 });
          }
        });
      });
    }
  } catch (error) { console.error(error); }

  try {
    if (window.Motion) {
      var animate = Motion.animate;
      var spring = function (k, d) { return { type: 'spring', stiffness: k, damping: d }; };
      if (Motion.hover) {
        Motion.hover('.home .btn', function (el) {
          animate(el, { scale: 1.03 }, spring(420, 22));
          return function () { animate(el, { scale: 1 }, spring(420, 24)); };
        });
        Motion.hover('.hm-card', function (el) {
          animate(el, { y: -4 }, spring(320, 22));
          return function () { animate(el, { y: 0 }, spring(320, 24)); };
        });
      }
    }
  } catch (error) { console.error(error); }
})();
