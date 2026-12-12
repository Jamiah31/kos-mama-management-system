// Animasi halaman publik: Lenis (gulir halus), GSAP + ScrollTrigger (animasi mengikuti gulir),
// dan Motion (interaksi tombol dan kartu). Halaman tetap berfungsi penuh tanpa JavaScript ini.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.getElementById('hd');

  // Header berubah menjadi bilah putih setelah digulir; tidak bergantung pada pustaka mana pun.
  function updateHeader() { header.classList.toggle('solid', window.scrollY > 40); }
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  if (reduce) return;

  // Memecah judul menjadi kata-kata agar bisa dianimasikan satu per satu.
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
      gsap.set('.rv', { opacity: 0, y: 36 });

      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.wi', { yPercent: 110, duration: 1, stagger: 0.06 })
        .from('.hm-hero .fade', { y: 24, opacity: 0, duration: 0.8, stagger: 0.1 }, '-=0.6')
        .from('.hm-float', { y: 40, opacity: 0, duration: 0.9 }, '-=0.5');

      gsap.to('.hm-hero-bg', {
        yPercent: 14, ease: 'none',
        scrollTrigger: { trigger: '.hm-hero', start: 'top top', end: 'bottom top', scrub: true },
      });
      gsap.to('.hm-float', { y: -8, duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1.8 });

      ScrollTrigger.batch('.rv', {
        start: 'top 88%', once: true,
        onEnter: function (items) { gsap.to(items, { y: 0, opacity: 1, duration: 0.9, stagger: 0.1, ease: 'power3.out' }); },
      });

      document.querySelectorAll('[data-count]').forEach(function (el) {
        var target = Number(el.dataset.count), counter = { n: 0 };
        ScrollTrigger.create({
          trigger: el, start: 'top 92%', once: true,
          onEnter: function () {
            gsap.to(counter, { n: target, duration: 1.6, ease: 'power2.out', onUpdate: function () { el.textContent = Math.round(counter.n); } });
          },
        });
      });

      gsap.fromTo('.reveal-img',
        { clipPath: 'inset(10% 10% 10% 10% round 36px)', scale: 1.12 },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', scale: 1, ease: 'none',
          scrollTrigger: { trigger: '.hm-room', start: 'top 85%', end: 'center center', scrub: true } });

      gsap.fromTo('.line-fill', { scaleX: 0 }, { scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: '#langkah', start: 'top 70%', end: 'bottom 70%', scrub: true } });

      // Klik menu: gulir halus ke bagian yang dituju.
      document.querySelectorAll('a[href^="#"]').forEach(function (link) {
        link.addEventListener('click', function (event) {
          var target = document.querySelector(link.getAttribute('href'));
          if (target && lenis) { event.preventDefault(); lenis.scrollTo(target, { offset: -70 }); }
        });
      });
    }
  } catch (error) { console.error(error); }

  try {
    if (window.Motion) {
      var animate = Motion.animate, spring = function (k, d) { return { type: 'spring', stiffness: k, damping: d }; };
      if (Motion.hover) {
        Motion.hover('.home .btn', function (el) {
          animate(el, { scale: 1.06 }, spring(420, 18));
          return function () { animate(el, { scale: 1 }, spring(420, 22)); };
        });
        Motion.hover('.hm-card', function (el) {
          animate(el, { y: -6 }, spring(300, 20));
          return function () { animate(el, { y: 0 }, spring(300, 24)); };
        });
      }
      if (Motion.press) {
        Motion.press('.home .btn', function (el) {
          animate(el, { scale: 0.94 }, { duration: 0.1 });
          return function () { animate(el, { scale: 1.06 }, spring(500, 20)); };
        });
      }
      // Tombol utama sedikit tertarik mengikuti kursor.
      document.querySelectorAll('.mag').forEach(function (el) {
        el.addEventListener('pointermove', function (event) {
          var box = el.getBoundingClientRect();
          animate(el, { x: (event.clientX - box.left - box.width / 2) * 0.25, y: (event.clientY - box.top - box.height / 2) * 0.35 }, spring(200, 15));
        });
        el.addEventListener('pointerleave', function () { animate(el, { x: 0, y: 0 }, spring(200, 12)); });
      });
    }
  } catch (error) { console.error(error); }
})();
