/* ==========================================================================
   GENERATION X8 · MOTION.JS
   Lapisan animasi tambahan (dari versi redesign): progres scroll, parallax hero,
   stagger reveal, angka berhitung. Tidak mengubah logika bawaan situs.
   ========================================================================== */
(() => {
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const q = s => document.querySelector(s);
  const qa = s => Array.from(document.querySelectorAll(s));
  const raf = fn => { let t = 0; return () => { if (!t) t = requestAnimationFrame(() => { t = 0; fn(); }); }; };
  const scrollY0 = () => (typeof scrollLockY !== 'undefined' && scrollLockY !== null) ? scrollLockY : window.scrollY;

  const nav = q('#nav');
  /* Esc menutup menu HP */
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav && nav.classList.contains('open')) {
      nav.classList.remove('open');
      const b = q('#burger');
      if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); }
    }
  });

  /* 2. Parallax hero (foto bergerak lebih lambat dari teks) */
  const slides = q('#slides');
  const heroTxt = q('.hero-txt');
  const cue = q('.scroll-cue');
  /* Digerakkan dengan interpolasi (lerp) supaya gerakannya mengalir, tidak patah-patah mengikuti roda mouse */
  let heroCur = window.scrollY, heroRun = false;
  const heroFrame = () => {
    const target = window.scrollY, vh = innerHeight;
    heroCur += (target - heroCur) * 0.14;
    if (Math.abs(target - heroCur) < 0.15) heroCur = target;
    const y = heroCur;
    if (y <= vh * 1.2) {
      if (slides && !REDUCE) slides.style.transform = `translate3d(0, ${(y * 0.3).toFixed(2)}px, 0) scale(${(1 + y / vh * 0.06).toFixed(4)})`;
      if (heroTxt && !REDUCE && innerWidth > 768) {
        heroTxt.style.transform = `translate3d(0, ${(y * 0.12).toFixed(2)}px, 0)`;
        heroTxt.style.opacity = Math.max(0, 1 - y / (vh * 0.8)).toFixed(3);
      }
      if (cue) cue.style.opacity = Math.max(0, 0.9 - y / (vh * 0.25)).toFixed(3);
    }
    if (heroCur !== target) requestAnimationFrame(heroFrame); else heroRun = false;
  };
  const updHero = () => { if (!heroRun) { heroRun = true; requestAnimationFrame(heroFrame); } };

  addEventListener('scroll', () => { if (slides) updHero(); }, { passive: true });

  /* 3. Stagger: beri indeks urut pada kartu di dalam grid (dipakai CSS) */
  const stagger = el => {
    Array.from(el.children).forEach((c, i) => { if (!c.style.getPropertyValue('--i')) c.style.setProperty('--i', i % 9); });
  };
  ['#members', '#gGrid', '#pGrid', '#waliGrid', '#orgCards', '#hStats'].forEach(sel => {
    const el = q(sel);
    if (!el) return;
    stagger(el);
    new MutationObserver(() => { el.querySelectorAll(':scope > *').forEach((c, i) => c.style.setProperty('--i', i % 9)); }).observe(el, { childList: true });
  });

  /* 4. Hitung naik (counter) saat terlihat */
  const fmt = n => new Intl.NumberFormat('id-ID').format(n);
  const count = (el, to) => {
    if (REDUCE) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 1500;
    const step = t => {
      const p = Math.min((t - t0) / dur, 1);
      el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    count(e.target, +e.target.dataset.count);
  }), { threshold: 0.4 });
  const watch = el => { el.dataset.count = el.dataset.count || parseInt(el.textContent.replace(/\D/g, ''), 10) || 0; el.textContent = '0'; cio.observe(el); };

  /* Angka ringkasan di halaman Prestasi */
  const waitStat = () => qa('.prestasi-stat-num').forEach(el => { if (!el.dataset.count) watch(el); });
  waitStat();

  /* 5. Perbaikan: setelah lightbox ditutup, fokus tidak boleh tertinggal di foto
        (kalau tertinggal, caption hover "nyangkut" dan tidak mau hilang/muncul normal).
        Hanya untuk pengguna mouse/sentuh; pengguna keyboard tetap punya fokusnya. */
  let usesPointer = false;
  addEventListener('pointermove', () => { usesPointer = true; }, { passive: true, once: true });
  addEventListener('pointerdown', () => { usesPointer = true; }, { passive: true, once: true });
  const lb = q('#lb');
  if (lb) new MutationObserver(() => {
    if (lb.classList.contains('on') || !usesPointer) return;
    const a = document.activeElement;
    if (a && a !== document.body && a.closest && a.closest('main, #lb')) a.blur();
  }).observe(lb, { attributes: true, attributeFilter: ['class'] });
})();
