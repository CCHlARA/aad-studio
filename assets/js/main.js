/* ==========================================================================
   AAD Studio · main.js
   - Auto-redirect from root /web/ to /web/de/ or /web/en/ by browser language
   - Intro placeholder timeline (replaced by real SVG/Lottie when ready)
   - Skip-intro behavior
   - Header reveal after intro
   - Letter highlight on scroll (the implicit AAD = Auftritt/Analog/Digital)
   - Cookie banner (DSGVO)
   - Smooth anchor scroll
   ========================================================================== */

(() => {
  'use strict';

  // ---------------------------------------------------------------------
  // 1. Root redirect — runs only on /web/index.html (no de/ or en/ in path)
  // ---------------------------------------------------------------------
  const path = window.location.pathname;
  const isRoot = !path.includes('/de/') && !path.includes('/en/');
  if (isRoot && document.documentElement.lang === '') {
    const stored = (() => { try { return localStorage.getItem('aad-lang'); } catch (_) { return null; } })();
    const browser = (navigator.language || 'de').slice(0, 2).toLowerCase();
    const target = stored || (browser === 'de' ? 'de' : 'en');
    const base = path.replace(/index\.html$/, '');
    window.location.replace(base + target + '/');
    return;
  }

  // ---------------------------------------------------------------------
  // 2. Language preference: remember the user's choice
  // ---------------------------------------------------------------------
  document.querySelectorAll('.lang-switcher a[data-lang]').forEach((a) => {
    a.addEventListener('click', () => {
      try { localStorage.setItem('aad-lang', a.dataset.lang); } catch (_) {}
    });
  });

  // ---------------------------------------------------------------------
  // 3. Intro — the travelling line
  //    DESIGN + BEGINNT (typewriter) → LINIE (slow draw; penumbra, texts
  //    turn white) → the line exits right, re-enters from the left →
  //    draws the AAD logo while gathering itself up → SCROLL text →
  //    triangle → the Bühne fades in and the base degrades to light.
  // ---------------------------------------------------------------------
  const hero    = document.querySelector('.hero');
  const skipBtn = document.querySelector('.skip-intro');
  const header  = document.querySelector('.site-header');
  const loading = document.querySelector('.loading-screen');
  const stage   = document.querySelector('.intro-stage');
  const reduce  = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const EASE_DRAW = 'cubic-bezier(0.45, 0.05, 0.55, 0.95)';
  const EASE_SOFT = 'cubic-bezier(0.16, 1, 0.3, 1)';
  const EASE_LINE = 'cubic-bezier(0.4, 0, 0.3, 1)';

  const qa = (sel) => (stage ? Array.from(stage.querySelectorAll(sel)) : []);
  const q  = (sel) => (stage ? stage.querySelector(sel) : null);

  const scene1   = q('.intro-scene--1');
  const scene2   = q('.intro-scene--2');
  const lineOut  = q('.intro-line--out');
  const lineIn   = q('.intro-line--in');
  const gDesign  = q('.grp-design');
  const gBeginnt = q('.grp-beginnt');
  const gLinie   = q('.grp-linie');
  const gArrow   = q('.grp-arrow');
  const tri      = q('.grp-arrow .tri');
  const heroVideo = q('.hero-video');
  // Loop video not delivered yet → hide the element, the still remains.
  heroVideo?.addEventListener('error', () => { heroVideo.style.display = 'none'; });

  const designLn  = qa('.grp-design .ln');
  const beginntLn = qa('.grp-beginnt .ln');
  const linieLn   = qa('.grp-linie .ln');
  const logoLn    = qa('.grp-logo .ln');
  const scrollLn  = qa('.grp-scroll .ln');
  const allLn     = [...designLn, ...beginntLn, ...linieLn, ...logoLn, ...scrollLn];

  // Anchor points in viewBox coordinates:
  //   scene 1: the LINIE line lives at y=147.22; the E's arm tip at x=411.61.
  //   scene 2: the logo baseline lives at y=57.17; the AAD stroke starts at x=7.35.
  const VB1 = { w: 413.61, h: 188.9, lineY: 147.22, eTipX: 411.61 };
  const VB2 = { w: 430.56, h: 143.03, baseY: 57.17, aStartX: 7.35 };

  const timers = [];
  const after = (ms, fn) => timers.push(setTimeout(fn, ms));
  let done = false;

  // Asymmetric dash + offset margin: the letter is fully invisible before
  // its stroke starts and no round-cap dots appear at path boundaries.
  const prep = (el, group) => {
    let len = 300;
    try { const l = el.getTotalLength(); if (l && isFinite(l)) len = l; } catch (_) {}
    el._len = len;
    el._rev = reverseFor(el, group, len);
    el.style.strokeDasharray  = (len + 1) + ' ' + (len + 5);
    el.style.strokeDashoffset = el._rev ? -(len + 3) : (len + 3);
    el.style.visibility = 'hidden';
  };
  const solid = (el) => {
    el.style.strokeDasharray = 'none';
    el.style.strokeDashoffset = '0';
    el.style.visibility = 'visible';
  };

  // Which end should the pen start from?
  //   General rule: start TOP-RIGHT, draw left then down.
  //   Exceptions N and R: start BOTTOM-LEFT, go up and left-to-right.
  //   LINIE: hand-tuned — L from the left edge, i top→down, N bottom→up,
  //          E from the bottom, finishing along its extended arm.
  //   Logo: authored order — the AAD is born where the line arrives.
  const reverseFor = (el, group, L) => {
    if (group === 'linie') return true;
    if (group === 'logo')  return false;
    let a, b;
    try { a = el.getPointAtLength(0); b = el.getPointAtLength(L); } catch (_) { return false; }
    const ch = el.getAttribute('data-ch');
    if (ch === 'N' || ch === 'R') return (b.y - b.x) > (a.y - a.x); // start bottom-left
    return (b.x - b.y) > (a.x - a.y);                               // start top-right
  };

  const draw = (el, startMs, durMs) => {
    after(startMs, () => {
      el.style.visibility = 'visible';
      const from = el._rev ? -(el._len + 3) : (el._len + 3);
      const a = el.animate(
        [{ strokeDashoffset: from }, { strokeDashoffset: 0 }],
        { duration: durMs, easing: EASE_DRAW, fill: 'forwards' }
      );
      a.addEventListener('finish', () => { el.style.strokeDashoffset = '0'; });
    });
  };
  // One letter at a time, short gaps so the stroke keeps flowing.
  const drawSeq = (list, startMs, base, k, gap) => {
    let t = startMs;
    list.forEach((el) => { const d = base + el._len * k; draw(el, t, d); t += d + gap; });
    return t - gap;
  };
  // Chain with slight overlap (for the logo).
  const drawChain = (list, startMs, base, k, ov) => {
    let t = startMs, end = startMs;
    list.forEach((el) => { const d = base + el._len * k; draw(el, t, d); end = t + d; t += d * ov; });
    return end;
  };
  const fade = (el, from, to, startMs, durMs) => {
    if (!el) return;
    el.style.opacity = from;
    el.animate([{ opacity: from }, { opacity: to }],
      { duration: durMs, delay: startMs, easing: EASE_SOFT, fill: 'forwards' })
      .addEventListener('finish', () => { el.style.opacity = to; });
  };

  // Align the logo onto the LINIE line and place the travelling lines.
  // Line thickness = the letters' stroke width (1.9 SVG units × scale).
  const alignScenes = () => {
    if (!scene1 || !scene2 || !lineOut || !lineIn || !stage) return;
    scene2.style.transform = 'translate(-50%,-50%)';
    const r1 = scene1.getBoundingClientRect(), s1 = r1.width / VB1.w;
    const lineY = r1.top + VB1.lineY * s1;
    const eTipX = r1.left + VB1.eTipX * s1;
    const r2 = scene2.getBoundingClientRect(), s2 = r2.width / VB2.w;
    const dy = lineY - (r2.top + VB2.baseY * s2);
    scene2.style.transform = 'translate(-50%, calc(-50% + ' + dy + 'px))';
    const aStartX = r2.left + VB2.aStartX * s2;
    const h = stage.getBoundingClientRect();
    const lw = Math.max(1.5, 1.9 * s1);
    [lineOut, lineIn].forEach((l) => {
      l.style.height = lw + 'px';
      l.style.borderRadius = (lw / 2) + 'px';
      l.style.top = (lineY - h.top - lw / 2) + 'px';
    });
    lineOut.style.left = (eTipX - h.left) + 'px';
    lineOut.style.width = Math.max(0, h.width - (eTipX - h.left)) + 'px';
    lineIn.style.left = '0px';
    lineIn.style.width = Math.max(0, aStartX - h.left) + 'px';
  };

  // Jump straight to the final resting state (skip / reduced motion)
  const finish = () => {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout); timers.length = 0;
    try { stage && stage.getAnimations({ subtree: true }).forEach((a) => a.cancel()); } catch (_) {}
    hero && hero.classList.add('is-dim', 'is-dark', 'is-done');
    alignScenes();
    if (scene1) scene1.style.opacity = '0';
    allLn.forEach(solid);
    if (lineOut) lineOut.style.opacity = '0';
    if (lineIn)  lineIn.style.opacity  = '0';
    if (scene2) scene2.style.opacity = '1';
    if (tri) tri.style.opacity = '1';
    gArrow && gArrow.classList.add('is-bouncing');
    loading && loading.classList.add('is-hidden');
    header && header.classList.add('is-visible');
    skipBtn && skipBtn.classList.remove('is-visible');
  };

  const run = () => {
    if (!stage || !scene1 || !scene2 || !lineOut || !lineIn) { finish(); return; }
    alignScenes();
    designLn.forEach((el) => prep(el, 'design'));
    beginntLn.forEach((el) => prep(el, 'beginnt'));
    linieLn.forEach((el) => prep(el, 'linie'));
    logoLn.forEach((el) => prep(el, 'logo'));
    scrollLn.forEach((el) => prep(el, 'scroll'));

    after(500,  () => loading && loading.classList.add('is-hidden'));
    after(1300, () => skipBtn && skipBtn.classList.add('is-visible'));

    // 1 · DESIGN — light background, the line draws letter by letter
    let t = 800;
    t = drawSeq(designLn, t, 170, 1.8, 45) + 250;

    // 2 · BEGINNT MIT EINER — typewriter, letter by letter
    t = drawSeq(beginntLn, t, 60, 1.1, 15) + 320;

    // 3 · LINIE — partial penumbra; the upper texts turn white (CSS)
    const tLinie = t;
    after(tLinie, () => hero && hero.classList.add('is-dim'));
    const linieEnd = drawSeq(linieLn,tLinie,240,3.1,70);

    // When the E finishes: texts dissolve and the line continues from
    // the E's arm tip out through the right edge of the screen.
    fade(gDesign,  1, 0, linieEnd, 800);
    fade(gBeginnt, 1, 0, linieEnd, 800);
    const tOut=linieEnd+100, OUT_GROW=450, OUT_BACK=420;
    after(tOut, () => {
      alignScenes();
      lineOut.style.transformOrigin = '0% 50%';
      lineOut.style.opacity = '1';
      lineOut.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
        { duration: OUT_GROW, easing: EASE_LINE, fill: 'forwards' });
    });
    // The line leaves the stage; everything fades together into full dark.
    const tOutBack = tOut + OUT_GROW + 80;
    after(tOutBack, () => {
      hero && hero.classList.add('is-dark');
      lineOut.style.transformOrigin = '100% 50%';
      lineOut.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }],
        { duration: OUT_BACK, easing: EASE_LINE, fill: 'forwards' })
        .addEventListener('finish', () => { lineOut.style.opacity = '0'; });
    });
    fade(gLinie, 1, 0, tOutBack, 800);

    // 4 · The line re-enters from the left edge up to the start of the A
    const tIn=tOutBack+OUT_BACK-80, IN_GROW=560;
    after(tIn, () => {
      scene2.style.opacity = '1';
      lineIn.style.transformOrigin = '0% 50%';
      lineIn.style.opacity = '1';
      lineIn.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
        { duration: IN_GROW, easing: EASE_LINE, fill: 'forwards' });
    });

    // 5 · Draws the AAD (and the rest) while the line gathers itself up
    const tLogo = tIn + IN_GROW;
    const logoEnd = drawChain(logoLn, tLogo, 180, 1.25, 0.72);
    after(tLogo, () => {
      lineIn.style.transformOrigin = '100% 50%';
      lineIn.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }],
        { duration:900,easing:EASE_LINE, fill: 'forwards' })
        .addEventListener('finish', () => { lineIn.style.opacity = '0'; });
    });

    // 6 · SCROLL DOWN … — automatic, drawn fast; behind it the Bühne
    //     fades in and the base degrades to light (hand-off to Auftritt).
    const tScroll = logoEnd + 300, SC_DUR = 140, SC_STAG = 40;
    scrollLn.forEach((el, i) => draw(el, tScroll + i * SC_STAG, SC_DUR));
    const scrollEnd = tScroll + (scrollLn.length - 1) * SC_STAG + SC_DUR;
    after(tScroll + 200, () => hero && hero.classList.add('is-done'));

    // 7 · Triangle (ref. PDF) + gentle idle bounce (final resting state)
    const tArrow = scrollEnd + 200;
    fade(tri, 0, 1, tArrow, 450);
    after(tArrow + 500, () => gArrow && gArrow.classList.add('is-bouncing'));
    after(tArrow + 150, () => header && header.classList.add('is-visible'));
    after(tArrow + 620, () => skipBtn && skipBtn.classList.remove('is-visible'));
  };

  skipBtn?.addEventListener('click', finish);
  window.addEventListener('resize', () => { if (done) alignScenes(); });

  if (reduce) finish();
  else run();

  // ---------------------------------------------------------------------
  // 4. The implicit AAD secret: highlight the matching letter in the
  //    header logo as the visitor scrolls through Auftritt / Analog / Digital.
  // ---------------------------------------------------------------------
  const logo = document.querySelector('.logo-mark');
  const sections = document.querySelectorAll('[data-section]');
  const navLinks = document.querySelectorAll('.site-nav a[href^="#"], .mobile-menu a[href^="#"]');
  if (logo && sections.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const name = entry.target.dataset.section;
          logo.classList.remove('is-auftritt', 'is-analog', 'is-digital');
          if (['auftritt', 'analog', 'digital'].includes(name)) {
            logo.classList.add('is-' + name);
          }
          // Rubro activo en negritas en el menú (desktop + móvil)
          navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + name));
        }
      });
    }, { threshold: 0.5 });
    sections.forEach((s) => observer.observe(s));
  }

  // ---------------------------------------------------------------------
  // 4b. Auftritt — das Konstruktionsraster und das Logo zeichnen sich,
  //     sobald die Bühne ins Bild kommt. Ohne JS bleibt alles sichtbar.
  // ---------------------------------------------------------------------
  const auftrittArt = document.querySelector('.auftritt-art');
  if (auftrittArt) {
    // Wichtig: die Klassen gehören immer auf das SVG selbst, beobachtet
    // wird dagegen die ganze Sektion (das SVG ist teilweise transparent).
    const drawArt = () => auftrittArt.classList.add('is-in');
    if (reduce || !('IntersectionObserver' in window)) {
      auftrittArt.classList.add('is-armed');
      drawArt();
    } else {
      auftrittArt.classList.add('is-armed');
      try {
        const artObserver = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            drawArt();
            artObserver.disconnect();
          }
        }, { threshold: 0.2 });
        artObserver.observe(auftrittArt.closest('.section-hero') || auftrittArt);
      } catch (_) { drawArt(); }
      // Sicherheitsnetz: das Raster darf nie dauerhaft unsichtbar bleiben.
      setTimeout(drawArt, 4000);
    }
  }

  // ---------------------------------------------------------------------
  // 5. Cookie banner (DSGVO)
  // ---------------------------------------------------------------------
  const banner = document.querySelector('.cookie-banner');
  const accept = banner?.querySelector('button');
  const accepted = (() => { try { return localStorage.getItem('aad-cookies') === 'ok'; } catch (_) { return false; } })();
  if (banner && !accepted) {
    setTimeout(() => banner.classList.add('is-visible'), 12000);
  }
  accept?.addEventListener('click', () => {
    try { localStorage.setItem('aad-cookies', 'ok'); } catch (_) {}
    banner.classList.remove('is-visible');
  });

  // ---------------------------------------------------------------------
  // 6. Smooth scroll on internal anchors (nav, mobile menu, section arrows)
  // ---------------------------------------------------------------------
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id && id.length > 1) {
        const target = document.querySelector(id);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        }
      }
    });
  });

  // ---------------------------------------------------------------------
  // 7. Mobile menu (hamburger) — appears on phones in place of the nav
  // ---------------------------------------------------------------------
  const navToggle = document.querySelector('.nav-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const setMenu = (open) => {
    if (!navToggle || !mobileMenu) return;
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) mobileMenu.removeAttribute('hidden');
    else mobileMenu.setAttribute('hidden', '');
  };
  navToggle?.addEventListener('click', () => {
    setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
  });
  mobileMenu?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', () => { if (window.innerWidth >= 768) setMenu(false); });

})();
