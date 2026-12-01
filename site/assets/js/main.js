/* Kihn's Plumbing & Heating: loader, scroll effects, reviews carousel, call-back form */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* -------------------------------------------------------------------
     LOADER: the house warms from minus 32 to 21 while the page loads,
     the logo pipes in, then the screen lifts like the shop's bay door.
     ------------------------------------------------------------------- */
  function runLoader() {
    const loader = $('#loader');
    if (!loader) { root.classList.add('is-ready'); return; }

    let seen = false;
    try { seen = sessionStorage.getItem('kihns-seen') === '1'; sessionStorage.setItem('kihns-seen', '1'); } catch (e) { /* storage blocked */ }

    const MIN = reduce ? 250 : seen ? 1000 : 2300;
    const HOLD = reduce ? 150 : seen ? 600 : 1050;
    const num = $('#ld-num'), status = $('#ld-status');
    const t0 = performance.now();
    let loaded = document.readyState === 'complete', skip = false, lastTemp = null, lastMsg = '';

    root.classList.add('is-loading');
    addEventListener('load', () => { loaded = true; }, { once: true });
    const skipIt = () => { skip = true; };
    loader.addEventListener('click', skipIt);
    addEventListener('keydown', skipIt, { once: true });

    const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const fmt = n => (n < 0 ? '−' + Math.abs(n) : String(n));

    function tick(now) {
      const el = now - t0;
      if (el > 5200) loaded = true; // never hold anyone hostage on a slow connection
      let p = clamp(el / MIN, 0, 1);
      if (!loaded) p = Math.min(p, .9);
      if (skip) p = 1;

      loader.style.setProperty('--p', p.toFixed(3));
      const temp = Math.round(-32 + 53 * ease(p));
      if (temp !== lastTemp) { num.textContent = fmt(temp); lastTemp = temp; }
      const msg = p < .14 ? 'Steinbach, 6:04 a.m. · Furnace off'
        : p < .92 ? 'Kihn’s is on it · Heating up'
        : 'Heat’s back on';
      if (msg !== lastMsg) { status.textContent = msg; lastMsg = msg; }
      if (p > .07) loader.classList.add('is-lit');

      if (p < 1) requestAnimationFrame(tick);
      else finish();
    }

    function finish() {
      loader.classList.add('is-done');
      setTimeout(() => {
        loader.classList.add('is-lift');
        root.classList.remove('is-loading');
        root.classList.add('is-ready');
        setTimeout(() => loader.classList.add('is-gone'), reduce ? 50 : 1200);
      }, HOLD);
    }

    requestAnimationFrame(tick);
  }

  /* -------------------------------------------------------------------
     SCROLL REVEALS
     ------------------------------------------------------------------- */
  function reveals() {
    const els = $$('[data-reveal], .obj, .foot-mark');
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('is-in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: .18, rootMargin: '0px 0px -6% 0px' });
    els.forEach(e => io.observe(e));
  }

  /* -------------------------------------------------------------------
     SCROLL-LINKED: nav, call bar, parallax, worries rail, process line
     ------------------------------------------------------------------- */
  function scrollFx() {
    const nav = $('#nav'), callbar = $('#callbar'), hero = $('.hero');
    const heroImg = $('.hero-photo img'), shopImg = $('.shop-photo img'), shopFrame = $('.shop-photo-frame');
    const list = $('.obj-list'), rail = $('.obj-rail');
    const stepsEl = $('.steps'), stepsLine = $('.steps-line'), steps = $$('.step');
    const cta = $('#contact');
    let lastY = scrollY, ticking = false;

    function update() {
      ticking = false;
      const y = scrollY, vh = innerHeight, wide = innerWidth > 900;

      // nav: solid once scrolled, tucks away on the way down, returns on the way up
      nav.classList.toggle('is-scrolled', y > 30);
      const goingDown = y > lastY + 4, goingUp = y < lastY - 4;
      if (y > vh * .9 && goingDown) nav.classList.add('is-hidden');
      else if (goingUp || y < vh * .5) nav.classList.remove('is-hidden');
      lastY = y;

      // mobile call bar after the hero, out of the way once the big number is on screen
      if (callbar) {
        const ctaTop = cta ? cta.getBoundingClientRect().top : Infinity;
        callbar.classList.toggle('is-show', y > hero.offsetHeight * .7 && ctaTop > vh * .6);
      }

      if (!reduce) {
        if (heroImg && y < vh * 1.2) {
          const h = heroImg.parentElement.parentElement.offsetHeight;
          const t = clamp(y / (hero.offsetHeight || 1), 0, 1);
          heroImg.style.transform = `translate3d(0, ${(-.08 * h + .08 * h * t).toFixed(1)}px, 0)`;
        }
        if (shopImg && shopFrame) {
          const r = shopFrame.getBoundingClientRect();
          if (r.bottom > 0 && r.top < vh) {
            const t = clamp((vh - r.top) / (vh + r.height), 0, 1);
            shopImg.style.transform = `translate3d(0, ${(-.16 * r.height * (1 - t)).toFixed(1)}px, 0)`;
          }
        }
      }

      if (list && rail && wide) {
        const r = list.getBoundingClientRect();
        rail.style.setProperty('--prog', clamp((vh * .55 - r.top) / r.height, 0, 1).toFixed(4));
      }

      if (stepsEl) {
        const r = stepsEl.getBoundingClientRect();
        if (wide) {
          const p = clamp((vh * .82 - r.top) / (vh * .45), 0, 1);
          stepsLine.style.setProperty('--prog', p.toFixed(4));
          steps.forEach((s, i) => s.classList.toggle('is-hot', p >= i / (steps.length - 1) - .02));
        } else {
          steps.forEach(s => s.classList.toggle('is-hot', s.getBoundingClientRect().top < vh * .72));
        }
      }
    }

    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    update();
  }

  /* -------------------------------------------------------------------
     REVIEWS CAROUSEL: auto-rolling, draggable with inertia, seamless loop
     ------------------------------------------------------------------- */
  function carousel() {
    const rv = $('#rv');
    if (!rv) return;
    const track = $('.rv-track', rv);
    const originals = [...track.children];

    // size the quote to its length so short raves read as big as long stories
    originals.forEach(c => {
      const n = $('.rv-text', c).textContent.trim().length;
      if (n < 70) c.classList.add('is-short');
      else if (n < 135) c.classList.add('is-mid');
    });
    originals.forEach(c => {
      const k = c.cloneNode(true);
      k.setAttribute('aria-hidden', 'true');
      track.appendChild(k);
    });

    let setW = 1, cardW = 360;
    const measure = () => {
      setW = track.scrollWidth / 2 || 1;
      const c = originals[0];
      cardW = c.offsetWidth + parseFloat(getComputedStyle(c).marginRight || 0);
    };
    measure();
    addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    const AUTO = reduce ? 0 : -38; // px per second, leftward
    let x = 0, v = 0, cur = AUTO, hover = false, dragging = false;
    let lastX = 0, lastT = 0, prev = 0, raf = 0, inView = false, moved = 0;

    const apply = () => {
      while (x <= -setW) x += setW;
      while (x > 0) x -= setW;
      track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    };

    function frame(t) {
      const dt = prev ? Math.min(.05, (t - prev) / 1000) : 0;
      prev = t;
      if (!dragging) {
        if (Math.abs(v) > 2) { x += v * dt; v *= Math.exp(-dt * 4); } else v = 0;
        const want = hover ? 0 : AUTO;
        cur += (want - cur) * Math.min(1, dt * 2.5);
        x += cur * dt;
      }
      apply();
      raf = inView ? requestAnimationFrame(frame) : 0;
    }
    const start = () => { if (!raf) { prev = 0; raf = requestAnimationFrame(frame); } };

    new IntersectionObserver(([en]) => { inView = en.isIntersecting; if (inView) start(); }, { rootMargin: '100px' }).observe(rv);

    rv.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; moved = 0; v = 0;
      lastX = e.clientX; lastT = performance.now();
      rv.classList.add('is-drag');
      try { rv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic or stale pointer */ }
    });
    rv.addEventListener('pointermove', e => {
      if (!dragging) return;
      const now = performance.now(), dx = e.clientX - lastX;
      x += dx; moved += Math.abs(dx);
      const inst = (dx / Math.max(1, now - lastT)) * 1000;
      v = v * .5 + inst * .5;
      lastX = e.clientX; lastT = now;
      apply();
    });
    const release = () => {
      if (!dragging) return;
      dragging = false;
      rv.classList.remove('is-drag');
      if (performance.now() - lastT > 90) v = 0;
      v = clamp(v, -4000, 4000);
      cur = 0; // ease back into the roll after a throw
    };
    rv.addEventListener('pointerup', release);
    rv.addEventListener('pointercancel', release);
    rv.addEventListener('lostpointercapture', release);
    rv.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
    rv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hover = false; });
    rv.addEventListener('dragstart', e => e.preventDefault());

    // buttons throw the track by about one card
    $$('.rv-btn').forEach(b => b.addEventListener('click', () => {
      const dir = Number(b.dataset.dir) || 1;
      v = -dir * cardW * 4; cur = 0; start();
    }));

    apply();
  }

  /* -------------------------------------------------------------------
     CALL-BACK FORM (Netlify Forms compatible; falls back to the phone)
     ------------------------------------------------------------------- */
  function form() {
    const f = $('form.cb');
    if (!f) return;
    const status = $('.cb-status', f), btn = $('.cb-send', f);
    f.addEventListener('submit', async e => {
      e.preventDefault();
      if (!f.reportValidity()) return;
      btn.disabled = true;
      status.textContent = 'Sending…';
      try {
        const res = await fetch(f.getAttribute('action') || '/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(new FormData(f)).toString(),
        });
        if (!res.ok) throw new Error(res.status);
        f.classList.add('is-sent');
        status.textContent = 'Got it. We’ll call you back as soon as we can.';
        f.reset();
      } catch (err) {
        status.textContent = 'That didn’t go through. Please call (204) 326-4341 and we’ll sort it out.';
      } finally {
        btn.disabled = false;
      }
    });
  }

  const yr = $('#yr');
  if (yr) yr.textContent = new Date().getFullYear();

  runLoader();
  reveals();
  scrollFx();
  carousel();
  form();
})();
