/* ==========================================================================
   GALERI: papan foto kenangan
   Foto tampil seperti cetakan polaroid yang ditempel miring di papan.
   Filter Semua / Ikhwan / Akhwat, disusun 2-3 kolom sesuai rasio foto,
   dimuat 24 foto per tahap (tombol "Lihat foto lainnya").
   ========================================================================== */

/* Tunggu data Firestore siap (asinkron). Bila gagal/timeout, data bawaan tetap dipakai. */
(window.siap || function (fn) { fn(); })(function () {

let currentFilteredGallery = [...GALERI];
let activeFilter = 'Semua';

const FILTERS = [
  { key: 'Semua', label: 'Semua' },
  { key: 'Ikhwan', label: 'Ikhwan' },
  { key: 'Akhwat', label: 'Akhwat' }
];

const PER_PAGE = 24;                         // jumlah foto per tahap
const wide = window.matchMedia('(min-width: 900px)');
let shown = 0;                               // jumlah foto yang sudah ditampilkan
let cols = [];                               // elemen kolom
let colH = [];                               // perkiraan tinggi tiap kolom (untuk membagi foto)

/* Foto kategori "Umum" tampil di filter Ikhwan maupun Akhwat (dan di Semua) */
const isUmum = g => String(g.kategori || '').toLowerCase() === 'umum';
const cocok = (g, k) => k === 'Semua' || isUmum(g) || g.kategori === k;

const ratio = g => Math.min(1.9, Math.max(0.7, (g.w || 4) / (g.h || 3)));   // batasi rasio ekstrem

function renderChips() {
  const count = k => GALERI.filter(g => cocok(g, k)).length;
  html($('#gChips'), FILTERS.map(f => `
    <button type="button" role="tab" class="g-chip${f.key === activeFilter ? ' on' : ''}" data-k="${f.key}" aria-selected="${f.key === activeFilter}">
      <span>${f.label}</span><em>${count(f.key)}</em>
    </button>
  `).join(''));
}

/* Foto "jatuh" ke papan saat masuk layar */
const dropIO = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  let n = 0;
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    const it = en.target;
    dropIO.unobserve(it);
    it.style.animationDelay = (n++ % 5) * 90 + 'ms';
    it.classList.add('g-in');
  });
}, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' }) : null;

function watchNew() {
  $$('#gGrid .gallery-item:not(.g-seen)').forEach(it => {
    it.classList.add('g-seen');
    if (dropIO) dropIO.observe(it); else it.classList.add('g-in');
  });
  $$('#gGrid .gallery-img-box img:not(.ld)').forEach(img => { if (img.complete && img.naturalWidth) img.classList.add('ld'); });
}

/* ---------- Susun kolom ---------- */
function buildCols() {
  const n = wide.matches ? 3 : 2;
  $('#gGrid').innerHTML = Array.from({ length: n }, () => '<div class="g-col"></div>').join('');
  cols = Array.from($('#gGrid').children);
  colH = new Array(n).fill(0);
}

/* kemiringan tiap foto dibuat tetap (bukan acak tiap muat) supaya susunan tidak berubah-ubah */
function tilt(idx) {
  let r = ((idx * 37) % 70) / 10 - 3.5;                     // -3.5° .. +3.4°
  if (Math.abs(r) < 0.9) r = r < 0 ? -1.3 : 1.3;            // jangan terlalu lurus
  return r;
}

function itemHTML(g, idx) {
  const r = tilt(idx);
  const tr = (-r * 1.6 + ((idx * 11) % 5) - 2).toFixed(1);   // lakban miring ke arah lain
  return `
    <div class="gallery-item tape-${idx % 3}" data-idx="${idx}" tabindex="0" role="button" style="--ar:${ratio(g).toFixed(3)};--r:${r.toFixed(1)}deg;--tr:${tr}deg" aria-label="Lihat foto ${idx + 1}: ${esc(g.caption)}">
      <div class="gallery-img-box">
        <img src="${cdn(g.src, 900)}" alt="${esc(g.caption)}" width="${g.w}" height="${g.h}" loading="lazy" decoding="async" onload="this.classList.add('ld')" onerror="fotoCadangan(this)">
      </div>
      <p class="g-note">${esc(g.caption)}</p>
    </div>`;
}

function appendItems(from, to) {
  const n = colH.length;
  const hOf = i => 1 / ratio(currentFilteredGallery[i]) + 0.2;   // + bingkai & tulisan
  const place = (i, c) => {
    cols[c].insertAdjacentHTML('beforeend', itemHTML(currentFilteredGallery[i], i));
    colH[c] += hOf(i);
  };
  const tail = Math.min(7, to - from);          // beberapa foto terakhir dicoba semua kombinasi kolom
  const mid = to - tail;
  for (let i = from; i < mid; i++) {            // sisanya: selalu ke kolom paling pendek
    let c = 0;
    for (let k = 1; k < n; k++) if (colH[k] < colH[c] - 0.001) c = k;
    place(i, c);
  }
  if (tail) {                                   // cari susunan yang membuat ujung kolom paling rata
    let best = null, bestSpread = Infinity;
    for (let combo = 0; combo < Math.pow(n, tail); combo++) {
      const h = colH.slice(); let x = combo; const pick = [];
      for (let t = 0; t < tail; t++) { const c = x % n; x = (x - c) / n; pick.push(c); h[c] += hOf(mid + t); }
      const spread = Math.max(...h) - Math.min(...h);
      if (spread < bestSpread - 0.0001) { bestSpread = spread; best = pick; }
    }
    best.forEach((c, t) => place(mid + t, c));
  }
  watchNew();
}

function renderMeta() {
  const total = currentFilteredGallery.length;
  const label = FILTERS.find(f => f.key === activeFilter).label;
  $('#gCount').textContent = activeFilter === 'Semua' ? `${total} foto` : `${total} foto ${label}`;

  const more = $('#gMore');
  if (total <= PER_PAGE || shown >= total) { more.innerHTML = ''; return; }
  more.innerHTML = `<button type="button" class="g-more-btn" id="gMoreBtn">Lihat foto lainnya</button><p class="g-more-txt">${shown} dari ${total} foto</p>`;
}

function renderGallery() {
  currentFilteredGallery = GALERI.filter(g => cocok(g, activeFilter));
  setupLightbox(currentFilteredGallery);

  if (!currentFilteredGallery.length) {
    $('#gMore').innerHTML = '';
    $('#gCount').innerHTML = '';
    html($('#gGrid'), `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
        <h4>Belum ada foto dalam kategori ini</h4>
        <p>Silakan pilih kategori lain di atas.</p>
      </div>
    `);
    return;
  }

  shown = Math.min(PER_PAGE, currentFilteredGallery.length);
  buildCols();
  appendItems(0, shown);
  renderMeta();
}

function loadMore() {
  const total = currentFilteredGallery.length;
  const next = Math.min(total, shown + PER_PAGE);
  appendItems(shown, next);
  shown = next;
  renderMeta();
  const b = $('#gMoreBtn'); if (b) b.focus({ preventScroll: true });
}

/* Ganti jumlah kolom saat layar berubah (HP <-> desktop), foto yang sudah tampil tetap ada */
const relayout = () => {
  if (!currentFilteredGallery.length) return;
  buildCols();
  appendItems(0, shown);
};
if (wide.addEventListener) wide.addEventListener('change', relayout); else if (wide.addListener) wide.addListener(relayout);

$('#gChips').onclick = e => {
  const b = e.target.closest('.g-chip');
  if (!b || b.dataset.k === activeFilter) return;
  activeFilter = b.dataset.k;
  renderChips();
  renderGallery();
};

$('#gMore').onclick = e => { if (e.target.closest('#gMoreBtn')) loadMore(); };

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

renderChips();
renderGallery();
});
