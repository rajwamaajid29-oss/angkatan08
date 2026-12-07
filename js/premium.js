/* ==========================================================================
   GENERATION X8 · PREMIUM.JS
   Lapisan interaksi tambahan: progres scroll, indikator navbar, parallax hero,
   stagger reveal, statistik berhitung. Tidak mengubah logika bawaan situs.
   ========================================================================== */
(() => {
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const q = s => document.querySelector(s);
  const qa = s => Array.from(document.querySelectorAll(s));
  const raf = fn => { let t = 0; return () => { if (!t) t = requestAnimationFrame(() => { t = 0; fn(); }); }; };
  const scrollY0 = () => (typeof scrollLockY !== 'undefined' && scrollLockY !== null) ? scrollLockY : window.scrollY;

  /* 1. Garis progres scroll di puncak halaman */
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<i></i>';
  document.body.appendChild(bar);
  const fill = bar.firstChild;
  const updProgress = raf(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    fill.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY0() / max) : 0})`;
  });

  /* 2. Navbar: indikator emas yang meluncur mengikuti tautan aktif / hover */
  const menu = q('#menu');
  const nav = q('#nav');
  let ind = null;
  if (menu) {
    ind = document.createElement('span');
    ind.className = 'nav-ind';
    ind.setAttribute('aria-hidden', 'true');
    menu.appendChild(ind);
  }
  const place = a => {
    if (!ind) return;
    if (!a || innerWidth <= 768) { menu.classList.remove('has-ind'); return; }
    const r = a.getBoundingClientRect();
    const m = menu.getBoundingClientRect();
    ind.style.width = Math.max(12, r.width - 36) + 'px';
    ind.style.transform = `translateX(${r.left - m.left + 18}px)`;
    menu.classList.add('has-ind');
  };
  const current = () => q('#menu a.on');
  if (menu) {
    qa('#menu a').forEach(a => {
      a.addEventListener('mouseenter', () => place(a));
      a.addEventListener('focus', () => place(a));
      a.addEventListener('blur', () => place(current()));
    });
    menu.addEventListener('mouseleave', () => place(current()));
    addEventListener('resize', raf(() => place(current())));
    place(current());
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(current()));
  }
  /* Esc menutup menu HP */
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav && nav.classList.contains('open')) {
      nav.classList.remove('open');
      const b = q('#burger');
      if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); }
    }
  });

  /* 3. Parallax hero (foto bergerak lebih lambat dari teks) */
  const slides = q('#slides');
  const heroTxt = q('.hero-txt');
  const cue = q('.scroll-cue');
  const updHero = raf(() => {
    const y = window.scrollY, vh = innerHeight;
    if (y > vh * 1.2) return;
    if (slides && !REDUCE) slides.style.transform = `translate3d(0, ${(y * 0.3).toFixed(1)}px, 0) scale(${(1 + y / vh * 0.06).toFixed(4)})`;
    if (heroTxt && !REDUCE && innerWidth > 768) {
      heroTxt.style.transform = `translate3d(0, ${(y * 0.12).toFixed(1)}px, 0)`;
      heroTxt.style.opacity = Math.max(0, 1 - y / (vh * 0.8)).toFixed(3);
    }
    if (cue) cue.style.opacity = Math.max(0, 0.9 - y / (vh * 0.25)).toFixed(3);
  });

  addEventListener('scroll', () => { updProgress(); if (slides) updHero(); }, { passive: true });
  addEventListener('resize', updProgress);
  updProgress();

  /* 4. Stagger: beri indeks urut pada kartu di dalam grid (dipakai CSS) */
  const stagger = el => {
    Array.from(el.children).forEach((c, i) => { if (!c.style.getPropertyValue('--i')) c.style.setProperty('--i', i % 9); });
  };
  ['#members', '#gGrid', '#pGrid', '#waliGrid', '#orgCards', '#aboutStats', '#hStats'].forEach(sel => {
    const el = q(sel);
    if (!el) return;
    stagger(el);
    new MutationObserver(() => { el.querySelectorAll(':scope > *').forEach((c, i) => c.style.setProperty('--i', i % 9)); }).observe(el, { childList: true });
  });

  /* 5. Hitung naik (counter) saat terlihat */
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

  /* Statistik di bagian Tentang (diambil dari data yang sudah ada) */
  const stats = q('#aboutStats');
  if (stats && typeof ANGKATAN !== 'undefined') {
    const anggota = (typeof SANTRI !== 'undefined' ? SANTRI.length : 0) + (typeof SANTRIWATI !== 'undefined' ? SANTRIWATI.length : 0);
    const items = [
      [anggota, 'Anggota angkatan'],
      [ANGKATAN.tahunLulus - ANGKATAN.tahunMasuk, 'Tahun bersama'],
      [typeof WALI !== 'undefined' ? WALI.length : 0, 'Wali kelas'],
      [typeof GALERI !== 'undefined' ? GALERI.length : 0, 'Foto kenangan']
    ].filter(x => x[0] > 0);
    stats.innerHTML = items.map(([v, l]) => `<div><b data-count="${v}">${v}</b><span>${l}</span></div>`).join('');
    stats.querySelectorAll('[data-count]').forEach(watch);
  }
  /* Angka ringkasan di halaman Prestasi */
  const waitStat = () => qa('.prestasi-stat-num').forEach(el => { if (!el.dataset.count) watch(el); });
  waitStat();
})();
