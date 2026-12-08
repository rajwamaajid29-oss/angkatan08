/* ==========================================================================
   GENERATION X8 - HOME JS (ORIGINAL CINEMATIC HERO + INTERACTIVE)
   ========================================================================== */

/* Tunggu data Firestore siap (asinkron, tidak memblokir render). Bila gagal/timeout, data bawaan tetap dipakai. */
(window.siap || function (fn) { fn(); })(function () {

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 1. Hero Sinematik Asli */
const ICON = {
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.3 2.2 1.7 3.9 3.9 4.2v3a7.3 7.3 0 0 1-3.8-1.2v6.2a5.7 5.7 0 1 1-5.7-5.7c.3 0 .6 0 .9.1v3.1a2.7 2.7 0 1 0 1.8 2.5V3h2.9z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z"/></svg>'
};

$('#hMeta').textContent = `Alumni ${A.pesantren}`;

const nm = $('#hNama');
nm.setAttribute('aria-label', A.nama);
nm.innerHTML = A.nama.split(' ').map((w, wi, arr) => {
  const base = arr.slice(0, wi).join(' ').length + (wi ? wi : 0);
  const letters = [...w].map((ch, i) => `<span class="ch" aria-hidden="true" style="--i:${base + i}">${esc(ch)}</span>`).join('');
  return `<span class="hw${wi > 0 ? ' acc' : ''}">${letters}</span>`;
}).join(' ');

$('#hTag').textContent = A.tagline;
$('#hSub').textContent = `${A.tahunMasuk} – ${A.tahunLulus}`;

$('#hSocial').innerHTML = Object.keys(A.sosmed).map(k => `
  <a href="${A.sosmed[k]}" target="_blank" rel="noopener" aria-label="${k}">${ICON[k] || ''}</a>
`).join('');

const totalMembers = SANTRI.length + SANTRIWATI.length;
const statsData = [
  [totalMembers, 'Anggota', 1],
  [A.tahunLulus, 'Lulus', 0]
];

$('#hStats').innerHTML = statsData.map(([v, l, c]) => `
  <div>
    <b ${c ? `data-to="${v}"` : ''}>${c ? 0 : v}</b>
    <span>${l}</span>
  </div>
`).join('');

/* Slideshow */
const SLIDE_MS = 2000; // jeda antar foto hero (ms)
let si = 0;
let timer = null;
const SLIDES = (Array.isArray(A.slides) && A.slides.length)
  ? A.slides
  : [{ src: fotoPlaceholder('Sampul Angkatan'), alt: A.nama }];
const n = SLIDES.length;
const KOSONG = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/* Foto pertama langsung dimuat; foto lain menyusul saat dibutuhkan (hemat ~1 MB di kunjungan pertama). */
$('#slides').innerHTML = SLIDES.map((s, i) => {
  const src = cdn(s.src, 1600);
  return `
  <img ${i === 0 ? `src="${src}" fetchpriority="high" decoding="sync"` : `src="${KOSONG}" data-src="${src}" loading="lazy" decoding="async"`} alt="${esc(s.alt)}" class="${i === 0 ? 'on' : ''}" onerror="fotoCadangan(this)"${s.pos ? ` style="object-position:${s.pos}"` : ''}>
`;
}).join('');
const slideImgs = [...$$('#slides img')];
function muatSlide(i) {
  const im = slideImgs[((i % n) + n) % n];
  if (!im || !im.dataset.src || im.dataset.muat) return;
  im.dataset.muat = '1';
  im.src = im.dataset.src;
}

$('#dots').innerHTML = SLIDES.map((_, i) => `
  <button aria-label="Slide ${i + 1}" data-i="${i}" class="${i === 0 ? 'on' : ''}"></button>
`).join('');

function showSlide(i) {
  si = (i + n) % n;
  muatSlide(si);
  muatSlide(si + 1);
  $$('#slides img').forEach((e, k) => e.classList.toggle('on', k === si));
  $$('#dots button').forEach((e, k) => e.classList.toggle('on', k === si));
  clearInterval(timer);
  timer = setInterval(() => showSlide(si + 1), SLIDE_MS);
}

$('#dots').style.setProperty('--slide-ms', SLIDE_MS + 'ms');
$('#dots').onclick = e => {
  if (e.target.dataset.i) showSlide(+e.target.dataset.i);
};
showSlide(0);

/* Angka Hero Menghitung Naik */
if (!REDUCE) {
  setTimeout(() => {
    $$('#hStats [data-to]').forEach(el => {
      const to = +el.dataset.to;
      const t0 = performance.now();
      function f(t) {
        const p = Math.min((t - t0) / 1400, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(f);
      }
      f(t0);
    });
  }, 400);
} else {
  $$('#hStats [data-to]').forEach(el => el.textContent = el.dataset.to);
}

/* Debu Emas Melayang di Hero (#dust Canvas) */
(() => {
  const cv = $('#dust');
  if (!cv || REDUCE) return;
  const ctx = cv.getContext('2d');
  let W, H, run = true, raf = 0, ps = [];

  const mk = init => ({
    x: Math.random() * W,
    y: init ? Math.random() * H : H + 10,
    r: Math.random() * 1.8 + 0.5,
    vy: -(Math.random() * 0.28 + 0.08),
    vx: (Math.random() - 0.5) * 0.12,
    a: Math.random() * 6.28,
    s: Math.random() * 0.02 + 0.006
  });

  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth;
    H = cv.clientHeight;
    cv.width = W * d;
    cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };

  size();
  ps = Array.from({ length: Math.round(Math.min(70, W / 18)) }, () => mk(true));
  window.addEventListener('resize', size);

  const tick = () => {
    raf = 0;
    if (!run) return;
    ctx.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.x += p.vx + Math.sin(p.a) * 0.15;
      p.y += p.vy;
      p.a += p.s;
      if (p.y < -10) Object.assign(p, mk(false));

      ctx.beginPath();
      ctx.fillStyle = `rgba(232, 198, 98, ${0.25 + 0.55 * Math.abs(Math.sin(p.a * 3))})`;
      ctx.shadowColor = 'rgba(217, 181, 74, 0.85)';
      ctx.shadowBlur = 6;
      ctx.arc(p.x, p.y, p.r, 0, 6.283);
      ctx.fill();
    }
    raf = requestAnimationFrame(tick);
  };

  new IntersectionObserver(e => {
    run = e[0].isIntersecting;
    if (run && !raf) raf = requestAnimationFrame(tick);
  }).observe(cv);
})();

/* Parallax Hero Scroll */
if (!REDUCE && window.matchMedia('(max-width: 768px)').matches) {
  const ht = $('.hero-txt');
  const dotsEl = $('#dots');
  let tk = 0;
  const upd = () => {
    tk = 0;
    const y = window.scrollY;
    const vh = window.innerHeight;
    if (y < vh && ht) {
      ht.style.transform = `translateY(${y * 0.18}px)`;
      ht.style.opacity = Math.max(0, 1 - y / (vh * 0.85));
    }
    if (dotsEl) dotsEl.style.opacity = Math.max(0, 1 - y / (vh * 0.35));
  };
  window.addEventListener('scroll', () => {
    if (!tk) tk = requestAnimationFrame(upd);
  }, { passive: true });
  upd();
}

/* 2. Tentang */
$('#ft1').src = cdn((A.fotoTentang && A.fotoTentang[0]) || fotoPlaceholder('Tentang Ikhwan'), 1200);
$('#ft2').src = cdn((A.fotoTentang && A.fotoTentang[1]) || fotoPlaceholder('Tentang Akhwat'), 1200);
$('#cerita').innerHTML = A.cerita.map(c => `<p>${esc(c)}</p>`).join('');

/* 3. Perjalanan (Timeline Interaktif) */
let activeTimelineYear = 0;
/* Foto dimuat saat section/tab benar-benar dilihat (lazy), bukan di awal halaman. */

function renderTimelineNav() {
  const nav = $('#timelineNav');
  const last = A.perjalanan.length - 1;
  nav.style.setProperty('--tl-p', last ? activeTimelineYear / last : 0);
  nav.innerHTML = A.perjalanan.map((item, idx) => `
    <button class="timeline-tab ${idx === activeTimelineYear ? 'on' : ''} ${idx < activeTimelineYear ? 'done' : ''}" data-idx="${idx}" role="tab" aria-selected="${idx === activeTimelineYear}" tabindex="${idx === activeTimelineYear ? 0 : -1}">
      <div class="timeline-tab-yr">${item.tahun}</div>
      <div class="timeline-tab-title">${esc(item.judul)}</div>
    </button>
  `).join('');
}

const TL_ARROW = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

let tlSeen = false; /* animasi pertama baru jalan saat section Perjalanan terlihat */
function showTimelineItem(idx, focusTab) {
  const total = A.perjalanan.length;
  activeTimelineYear = Math.max(0, Math.min(total - 1, idx));
  renderTimelineNav();
  if (focusTab) $('#timelineNav .timeline-tab.on').focus();
  const p = A.perjalanan[activeTimelineYear];
  const box = $('#timelineDisplay');
  box.classList.remove('swap');
  box.innerHTML = `
    <div class="timeline-photos">
      ${p.fotos.map((f, i) => `<img src="${cdn(f, 1200)}" alt="${esc(p.judul)} - foto ${i + 1}" loading="lazy" decoding="async" onerror="fotoCadangan(this)" data-i="${i}" tabindex="0" role="button" aria-label="Perbesar foto ${i + 1}: ${esc(p.judul)}">`).join('')}
    </div>
    <div class="timeline-panel-info">
      <span class="timeline-badge">${esc(p.highlight)}</span>
      <h3>${p.tahun} · ${esc(p.judul)}</h3>
      <p>${esc(p.teks)}</p>
      <div class="timeline-detail-box">
        <strong>Fokus Tahun Ini:</strong> ${esc(p.detail)}
      </div>
      <div class="timeline-ctrl">
        <span class="timeline-count">0${activeTimelineYear + 1} <small>/ 0${total}</small></span>
        <button class="tl-btn" data-dir="-1" aria-label="Tahun sebelumnya" ${activeTimelineYear === 0 ? 'disabled' : ''}>${TL_ARROW('m15 18-6-6 6-6')}</button>
        <button class="tl-btn" data-dir="1" aria-label="Tahun berikutnya" ${activeTimelineYear === total - 1 ? 'disabled' : ''}>${TL_ARROW('m9 18 6-6-6-6')}</button>
      </div>
    </div>
  `;
  void box.offsetWidth;
  if (!REDUCE && tlSeen) box.classList.add('swap');
}

$('#timelineNav').onclick = e => {
  const tab = e.target.closest('.timeline-tab');
  if (tab) showTimelineItem(+tab.dataset.idx);
};

$('#timelineNav').onkeydown = e => {
  const next = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (!next) return;
  e.preventDefault();
  showTimelineItem(activeTimelineYear + next, true);
};

const openTimelinePhoto = img => {
  const p = A.perjalanan[activeTimelineYear];
  setupLightbox(p.fotos.map(f => ({
    src: cdn(f, 1600),
    caption: `${p.tahun} · ${p.judul}`,
    kategori: p.highlight
  })));
  showLightbox(+img.dataset.i);
};

$('#timelineDisplay').onclick = e => {
  const b = e.target.closest('.tl-btn');
  if (b && !b.disabled) return showTimelineItem(activeTimelineYear + +b.dataset.dir);
  const img = e.target.closest('.timeline-photos img');
  if (img) openTimelinePhoto(img);
};

$('#timelineDisplay').onkeydown = e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const img = e.target.closest('.timeline-photos img');
  if (!img) return;
  e.preventDefault();
  openTimelinePhoto(img);
};

showTimelineItem(0);
{
  const sec = $('#perjalanan');
  const start = () => { tlSeen = true; $('#timelineDisplay').classList.add('swap'); };
  if (REDUCE || !('IntersectionObserver' in window)) tlSeen = true;
  else new IntersectionObserver((es, ob) => {
    if (es.some(e => e.isIntersecting)) { ob.disconnect(); start(); }
  }, { threshold: 0.25 }).observe(sec);
}

/* 4. Wali Kelas */
$('#waliGrid').innerHTML = WALI.map((w, i) => `
  <article class="wali-card rv" data-wali="${i}" tabindex="0" role="button" aria-label="Lihat foto ${esc(w.nama)}">
    <div class="wali-photo">
      <img src="${cdn(w.foto, 900) || avatar(w.nama)}" alt="${esc(w.nama)}" loading="lazy" onerror="avatarCadangan(this)">
    </div>
    <div class="wali-body">
      <h3>${esc(w.nama)}</h3>
      <span class="wali-role">${esc(w.jabatan)}</span>
      <p class="wali-desc">${esc(w.deskripsi)}</p>
      <div class="wali-pesan">"${esc(w.pesan)}"</div>
    </div>
  </article>
`).join('');

const openWaliPhoto = idx => {
  const w = WALI[idx];
  if (!w) return;
  setupLightbox([{ src: cdn(w.foto, 1600), caption: w.nama, kategori: w.jabatan, face: true }]);
  showLightbox(0);
};

$('#waliGrid').addEventListener('click', e => {
  const card = e.target.closest('.wali-card[data-wali]');
  if (card) openWaliPhoto(+card.dataset.wali);
});

$('#waliGrid').addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const card = e.target.closest('.wali-card[data-wali]');
  if (!card) return;
  e.preventDefault();
  openWaliPhoto(+card.dataset.wali);
});

/* 5. Keluarga Angkatan (Interactive Member Filter & Modal) */
const HOME_LIMIT_DESKTOP = 15; // jumlah santri tampil di home (desktop)
const HOME_LIMIT_MOBILE = 14;  // jumlah santri tampil di home (mobile)
const isMobile = () => matchMedia('(max-width: 768px)').matches;
const homeLimit = () => isMobile() ? HOME_LIMIT_MOBILE : HOME_LIMIT_DESKTOP;
let currentGender = 'putra';
const getMembersData = () => currentGender === 'putra' ? SANTRI : SANTRIWATI;

function populateClassFilter() {
  const classes = ['Semua', ...new Set(getMembersData().map(m => m.kelas))];
  $('#kelas').innerHTML = classes.map(c => `
    <option value="${c}">${c === 'Semua' ? 'Semua Kelas' : 'Kelas ' + c}</option>
  `).join('');
  $('#kelas').style.display = currentGender === 'putri' ? 'none' : '';
}

function renderMembers() {
  const q = $('#q').value.trim().toLowerCase();
  const k = $('#kelas').value;
  $('#clearQ').hidden = !q;

  const filtered = getMembersData().filter(m => {
    const matchName = m.nama.toLowerCase().includes(q) || ((m.alamat || m.asal || '').toLowerCase().includes(q));
    const matchClass = (k === 'Semua' || m.kelas === k);
    return matchName && matchClass;
  });

  const shown = filtered.slice(0, homeLimit());
  $('#count').textContent = `Menampilkan ${shown.length} dari ${getMembersData().length} ${currentGender === 'putra' ? 'santri putra' : 'santriwati putri'}`;
  const all = $('#allMembers');
  all.href = `santri.html?g=${currentGender}`;
  all.textContent = currentGender === 'putra' ? 'Lihat Semua Siswa →' : 'Lihat Semua Siswi →';

  if (!filtered.length) {
    html($('#members'), `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="m14 8-6 6M8 8l6 6"/></svg>
        <h4>Tidak ditemukan santri yang cocok</h4>
        <p>Coba gunakan kata kunci nama atau filter kelas yang berbeda.</p>
      </div>
    `);
    return;
  }

  html($('#members'), shown.map((m, i) => `
    <div class="member-card rv" data-name="${esc(m.nama)}" tabindex="0" role="button" aria-label="Lihat profil ${esc(m.nama)}">
      <div class="member-photo">
        <img src="${cdn(m.foto, 600) || avatar(m.nama)}" alt="${esc(m.nama)}" loading="lazy"${fokusStyle(m)} onerror="avatarCadangan(this)">
      </div>
      <div class="member-info">
        <h4>${esc(m.nama)}</h4>
        <span class="member-sub">Kelas ${esc(m.kelas)}${(m.alamat || m.asal) ? ' · ' + esc(m.alamat || m.asal) : ''}</span>
      </div>
    </div>
  `).join(''));
}

function showMemberDetail(name) {
  const member = getMembersData().find(m => m.nama === name);
  if (member) openMemberModal(member, currentGender);
}

$('#members').onclick = e => {
  const card = e.target.closest('.member-card');
  if (card) showMemberDetail(card.dataset.name);
};

$('#members').onkeydown = e => {
  if (e.key === 'Enter' || e.key === ' ') {
    const card = e.target.closest('.member-card');
    if (card) {
      e.preventDefault();
      showMemberDetail(card.dataset.name);
    }
  }
};

/* Gender Tabs */
$$('.tabs button').forEach(btn => {
  btn.onclick = () => {
    currentGender = btn.dataset.t;
    $$('.tabs button').forEach(b => {
      const active = b === btn;
      b.classList.toggle('on', active);
      b.setAttribute('aria-selected', String(active));
    });
    populateClassFilter();
    renderMembers();
  };
});

$('#q').oninput = renderMembers;
$('#clearQ').onclick = () => {
  $('#q').value = '';
  renderMembers();
  $('#q').focus();
};
$('#kelas').onchange = renderMembers;

populateClassFilter();
renderMembers();

/* Sesuaikan jumlah kartu saat layar berpindah mobile/desktop */
const mqHome = matchMedia('(max-width: 768px)');
let wasMobile = mqHome.matches;
const onHomeBreakpoint = () => {
  if (mqHome.matches !== wasMobile) {
    wasMobile = mqHome.matches;
    renderMembers();
  }
};
mqHome.addEventListener ? mqHome.addEventListener('change', onHomeBreakpoint) : mqHome.addListener(onHomeBreakpoint);

/* 6. Sekilas Galeri Preview */
const previewList = GALERI.slice(0, 6);
setupLightbox(GALERI);

html($('#gGrid'), previewList.map((g, i) => `
  <div class="gallery-item rv" data-idx="${i}" tabindex="0" role="button" aria-label="Perbesar foto: ${esc(g.caption)}">
    <div class="gallery-img-box">
      <img src="${cdn(g.src, 900)}" alt="${esc(g.caption)}" loading="lazy" onerror="fotoCadangan(this)">
    </div>
    <div class="gallery-overlay">${GALERI_CAP(g)}</div>
  </div>
`).join(''));

$('#gGrid').onclick = e => {
  const item = e.target.closest('.gallery-item');
  if (item) showLightbox(+item.dataset.idx);
};

$('#gGrid').onkeydown = e => {
  if (e.key === 'Enter' || e.key === ' ') {
    const item = e.target.closest('.gallery-item');
    if (item) {
      e.preventDefault();
      showLightbox(+item.dataset.idx);
    }
  }
};

observe();
});
