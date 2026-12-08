/* ==========================================================================
   GENERATION X8 - COMMON JS (INTERACTIVE & UNSLOPPED)
   ========================================================================== */

document.documentElement.classList.add('js');

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const A = ANGKATAN;
const PAGE = document.body.dataset.page;

/* ==========================================================================
   Kunci scroll halaman saat popup (kartu detail / lightbox) terbuka.
   Memakai teknik body position:fixed supaya benar-benar terkunci di desktop
   maupun HP (iOS), lalu posisi scroll dikembalikan persis saat popup ditutup.
   ========================================================================== */
let scrollLockY = null;

function setScrollLock(lock) {
  const html = document.documentElement;
  const body = document.body;
  if (lock && scrollLockY === null) {
    scrollLockY = window.scrollY;
    body.style.top = `-${scrollLockY}px`;
    html.classList.add('is-scroll-locked');
    body.classList.add('is-scroll-locked');
  } else if (!lock && scrollLockY !== null) {
    const y = scrollLockY;
    scrollLockY = null;
    html.classList.remove('is-scroll-locked');
    body.classList.remove('is-scroll-locked');
    body.style.top = '';
    window.scrollTo({ top: y, left: 0, behavior: 'instant' });
  }
}

/* Dipanggil setiap popup dibuka/ditutup: terkunci selama ada popup yang terbuka */
function syncScrollLock() {
  const m = document.getElementById('detailModal');
  const l = document.getElementById('lb');
  setScrollLock(!!((m && m.classList.contains('on')) || (l && l.classList.contains('on'))));
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

/* Fokus foto kartu santri (opsional): fokus: { x: 50, y: 30, zoom: 1.8, geser: -10 }
   x & y = posisi wajah dalam persen, zoom = perbesaran, geser (opsional) = naik/turun dalam persen. Tanpa field ini foto tampil standar. */
const fokusStyle = m => {
  const f = m && m.fokus;
  if (!f) return '';
  return ` style="--fx:${+f.x || 50}%;--fy:${+f.y || 20}%;--fz:${+f.zoom || 1};--fty:${+f.geser || 0}%"`;
};

/* Caption hover untuk foto galeri (dipakai Beranda & halaman Galeri) */
const GALERI_CAP = g => `<span class="g-cap"><b>${esc(g.caption)}</b>${g.kategori ? `<span>${esc(g.kategori)}</span>` : ''}</span><span class="g-zoom" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/></svg></span>`;

/* Signature SVG: Rub el Hizb (Bintang 8 Islami) */
const STAR_SVG = `<svg class="star-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 3.6 4.4-.8.8 4.4 3.6 2.6-3.6 2.6-.8 4.4-4.4-.8-2.6 3.6-2.6-3.6-4.4.8-.8-4.4-3.6-2.6 3.6-2.6.8-4.4 4.4.8z"/></svg>`;

/* Title dinamis */
const PAGE_TITLES = {
  home: 'Beranda',
  organisasi: 'Struktur Organisasi OSIS',
  galeri: 'Dokumentasi Galeri',
  santri: 'Keluarga Angkatan',
  '404': 'Halaman Tidak Ditemukan'
};
document.title = `${A.nama} · ${PAGE_TITLES[PAGE] || 'Angkatan Ke-8'}`;

/* Injeksi Navigasi, Footer, Progress, Modal, dan Lightbox */
/* Menu navbar: ubah di sini. Format: [file halaman, teks menu, kode halaman] */
const MENU = [
  ['index.html', 'Home', 'home'],
  ['organisasi.html', 'Organisasi', 'organisasi'],
  ['santri.html', 'Santri', 'santri'],
  ['galeri.html', 'Galeri', 'galeri']
];

/* Header */
const mainEl = document.querySelector('main');
if (mainEl && !mainEl.id) mainEl.id = 'main';
document.body.insertAdjacentHTML('afterbegin', `
  <a class="skip-link" href="#main">Lompat ke konten utama</a>
  <header id="nav">
    <div class="wrap bar">
      <a href="index.html" class="brand" id="brand" aria-label="Beranda ${esc(A.nama)}">
        <img class="brand-logo" src="foto/logo/logo.png" alt="" width="41" height="46">
        <span>${esc(A.singkat)}</span>
      </a>
      <nav id="menu" aria-label="Menu Utama">
        ${MENU.map(m => `<a href="${m[0]}" class="${m[2] === PAGE ? 'on' : ''}"${m[2] === PAGE ? ' aria-current="page"' : ''}>${m[1]}</a>`).join('')}
      </nav>
      <button id="burger" aria-label="Buka Menu" aria-expanded="false">
        <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="2" fill="none"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
      </button>
    </div>
  </header>
`);

/* Daftar sosial media (link diatur di js/data/angkatan.js → sosmed) */
const SOSMED = [
  ['instagram', 'Instagram', '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none"/></svg>'],
  ['tiktok', 'TikTok', '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M16.6 3c.3 2.2 1.7 3.9 3.9 4.2v3a7.3 7.3 0 0 1-3.8-1.2v6.2a5.7 5.7 0 1 1-5.7-5.7c.3 0 .6 0 .9.1v3.1a2.7 2.7 0 1 0 1.8 2.5V3h2.9z"/></svg>'],
  ['youtube', 'YouTube', '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z"/></svg>']
];

/* Footer */
document.body.insertAdjacentHTML('beforeend', `
  <footer>
    <div class="foot-bg" aria-hidden="true"></div>
    <div class="wrap">
      <span class="foot-kicker"><i aria-hidden="true">✦</i> Angkatan Ke-8 · Masa Bakti 2022 – 2025</span>
      <div class="foot-grid">
        <div class="foot-brand">
          <div class="footer-brand">${esc(A.nama)}</div>
          <p class="footer-tag">${esc(A.tagline)}</p>
          <p class="footer-close">Kita boleh berpisah jalan menapaki takdir masing-masing, namun kenangan dan hafalan di Ar-Rasyid akan senantiasa menyatukan doa kita.</p>
        </div>
        <nav class="foot-col" aria-label="Jelajahi">
          <h4>Jelajahi</h4>
          ${MENU.map(m => `<a href="${m[0]}">${m[1]}</a>`).join('')}
        </nav>
        <div class="foot-col">
          <h4>Ikuti kami</h4>
          <p class="foot-note">Ikuti kabar dan kenangan angkatan kita.</p>
          <div class="footer-social">
            ${SOSMED.filter(x => A.sosmed[x[0]]).map(x => `
            <a href="${A.sosmed[x[0]]}" target="_blank" rel="noopener" aria-label="${x[1]}">
              <span class="ico">${x[2]}</span>
              ${x[1]}
            </a>`).join('')}
          </div>
        </div>
      </div>
      <div class="footer-copy">
        <span>© ${new Date().getFullYear()} ${esc(A.nama)} · Pesantren Tahfidz Ar-Rasyid. Seluruh hak cipta dilindungi.</span>
        <button type="button" class="foot-top-btn" id="footTop" aria-label="Kembali ke atas">
          Kembali ke atas
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
        </button>
      </div>
    </div>
  </footer>
`);
document.getElementById('footTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* Modal Global & Lightbox Container */
document.body.insertAdjacentHTML('beforeend', `
  <!-- Modal Detail -->
  <div id="detailModal" class="modal-backdrop" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="modal-card">
      <button class="modal-close-btn" id="modalClose" aria-label="Tutup Detail">✕</button>
      <div id="modalBody"></div>
    </div>
  </div>

  <!-- Lightbox Sinematik -->
  <div id="lb" class="lb" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="lb-header">
      <span class="lb-counter" id="lbCounter">1 / 1</span>
      <div class="lb-actions">
        <button id="lbX" class="btn-icon" aria-label="Tutup Lightbox">✕</button>
      </div>
    </div>
    <div class="lb-stage">
      <button id="lbP" class="lb-arrow prev" aria-label="Foto Sebelumnya">‹</button>
      <figure>
        <div class="lb-photo">
          <img id="lbImg" alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">
        </div>
        <figcaption>
          <div class="lb-title" id="lbTitle"></div>
          <div class="lb-meta" id="lbMeta"></div>
        </figcaption>
      </figure>
      <button id="lbN" class="lb-arrow next" aria-label="Foto Berikutnya">›</button>
    </div>
    <div class="lb-thumbs" id="lbThumbs" aria-label="Pratinjau Thumbnail Foto"></div>
  </div>
`);

/* Nav solid saat scroll */
const nav = $('#nav');
const burger = $('#burger');
burger.onclick = () => {
  const isOpen = nav.classList.toggle('open');
  burger.setAttribute('aria-expanded', String(isOpen));
};

/* Menu HP menutup saat pengunjung mengetuk di mana saja di luar tombol menu */
document.addEventListener('click', e => {
  if (!nav.classList.contains('open') || burger.contains(e.target)) return;
  nav.classList.remove('open');
  burger.setAttribute('aria-expanded', 'false');
});

const handleScroll = () => {
  const y = scrollLockY !== null ? scrollLockY : window.scrollY;
  nav.classList.toggle('solid', PAGE !== 'home' || y > 40);
};
window.addEventListener('scroll', handleScroll, { passive: true });
handleScroll();

/* ==========================================================================
   Intersection Observer (Reveal)
   ========================================================================== */
const io = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

const observe = () => {
  $$('.rv:not(.in)').forEach(el => io.observe(el));
};
const html = (el, content) => {
  el.innerHTML = content;
  observe();
};

/* ==========================================================================
   Modal Global Logic
   ========================================================================== */
const modal = $('#detailModal');
const modalClose = $('#modalClose');

/* Fokus keyboard untuk dialog: simpan asal fokus, fokuskan dialog, dan jaga Tab tetap di dalam. */
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
let _fokusAsal = null;
function simpanFokus() { _fokusAsal = document.activeElement; }
function pulihkanFokus() {
  const el = _fokusAsal; _fokusAsal = null;
  if (el && el.focus) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
}
function daftarFokus(el) {
  return Array.from(el.querySelectorAll(FOCUSABLE)).filter(x => x.getClientRects().length || x === document.activeElement);
}
function jebakFokus(el, e) {
  if (e.key !== 'Tab') return;
  const f = daftarFokus(el);
  if (!f.length) { e.preventDefault(); el.focus(); return; }
  const a = f[0], z = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === a || !el.contains(document.activeElement))) { e.preventDefault(); z.focus(); }
  else if (!e.shiftKey && (document.activeElement === z || !el.contains(document.activeElement))) { e.preventDefault(); a.focus(); }
}

function openModal(contentHtml) {
  simpanFokus();
  $('#modalBody').innerHTML = contentHtml;
  modal.classList.add('on');
  modal.setAttribute('aria-hidden', 'false');
  syncScrollLock();
  requestAnimationFrame(() => { const f = daftarFokus(modal); (f[0] || modalClose).focus(); });
}

function closeModal() {
  modal.classList.remove('on');
  modal.setAttribute('aria-hidden', 'true');
  syncScrollLock();
  pulihkanFokus();
}

modalClose.onclick = closeModal;
modal.onclick = e => {
  if (e.target === modal) closeModal();
};

/* Modal Santri (dipakai di Home & halaman Santri) */
function openMemberModal(member, gender) {

  const val = v => (v && String(v).trim()) ? esc(v) : '<em class="modal-empty">Belum diisi</em>';
  const lokasi = member.alamat || member.asal;
  const foto = cdn(member.foto, 1200) || avatar(member.nama);
  const item = (icon, label, value, full) => `
    <div class="modal-info-item${full ? ' full' : ''}">
      <span class="mi-ico">${icon}</span>
      <div class="mi-txt"><small>${label}</small><strong>${value}</strong></div>
    </div>`;

  const modalHtml = `
    <div class="modal-header-hero">
      <img src="${foto}" alt="" onerror="avatarCadangan(this)">
      <div class="modal-header-shade"></div>
      <div class="modal-avatar-box">
        <img src="${foto}" alt="Foto ${esc(member.nama)}" style="--zoom:${member.zoom || 1};--ty:${member.zoomY || 0}px" onerror="avatarCadangan(this)">
      </div>
    </div>
    <div class="modal-content">
      <h3>${esc(member.nama)}</h3>
      <div class="modal-badge-row">
        <span class="modal-pill">Kelas ${esc(member.kelas)}</span>
        <span class="modal-pill">${gender === 'putra' ? 'Santri Ikhwan' : 'Santriwati Akhwat'}</span>
        <span class="modal-pill">Angkatan ${A.angkatanKe}</span>
      </div>
      <div class="modal-info-grid">
        ${item(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`, 'Alamat / Asal Daerah', val(lokasi), true)}
        ${item(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 12 6a5.5 5.5 0 0 0-10 2.5C2 14 12 21 12 21s4-2.7 7-7Z"/></svg>`, 'Hobi', val(member.hobi))}
        ${item(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>`, 'Lanjut Sekolah ke', val(member.lanjut))}
        ${item(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/></svg>`, 'Cita-Cita', val(member.citaCita), true)}
      </div>
      <div class="modal-quote-wrap">
        <div class="modal-quote-label">Motivasi / Kata-Kata</div>
        <blockquote class="modal-quote">${esc(member.quote || 'Semoga Allah senantiasa meridhoi setiap langkah persaudaraan kita.')}</blockquote>
      </div>
    </div>
  `;

  openModal(modalHtml);

  const avatarBox = $('.modal-avatar-box');
  const openMemberPhoto = () => {
    setupLightbox([{
      src: cdn(member.foto, 1600),
      caption: member.nama,
      kategori: gender === 'putra' ? 'Santri Ikhwan' : 'Santriwati Akhwat',
      lokasi: `Kelas ${member.kelas}`,
      face: true,
      pos: member.fokus ? `${+member.fokus.x || 50}% ${+member.fokus.y || 25}%` : ''
    }]);
    showLightbox(0);
  };

  avatarBox.classList.add('is-clickable');
  avatarBox.setAttribute('role', 'button');
  avatarBox.setAttribute('tabindex', '0');
  avatarBox.setAttribute('aria-label', `Lihat foto ${member.nama}`);
  avatarBox.onclick = openMemberPhoto;
  avatarBox.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openMemberPhoto();
    }
  };
}

/* ==========================================================================
   Lightbox Global Logic (Interactive with Thumbnails Strip)
   ========================================================================== */
let _lbList = [];
let _lbIndex = 0;

function setupLightbox(items) {
  _lbList = items;
  const single = items.length <= 1;
  const thumbsContainer = $('#lbThumbs');
  thumbsContainer.style.display = single ? 'none' : '';
  $('#lbP').style.display = single ? 'none' : '';
  $('#lbN').style.display = single ? 'none' : '';
  $('#lbCounter').style.display = single ? 'none' : '';
  thumbsContainer.innerHTML = items.map((item, idx) => `
    <button class="lb-thumb ${idx === _lbIndex ? 'on' : ''}" data-idx="${idx}" aria-label="Lihat foto ${idx + 1}">
      <img src="${cdn(item.src, 160) || avatar(item.caption)}" alt="${esc(item.caption)}" loading="lazy" onerror="fotoCadangan(this)">
    </button>
  `).join('');

  thumbsContainer.onclick = e => {
    const btn = e.target.closest('.lb-thumb');
    if (btn) showLightbox(+btn.dataset.idx);
  };
}

function showLightbox(idx) {
  if (!_lbList.length) return;
  const sudahTerbuka = $('#lb').classList.contains('on');
  if (!sudahTerbuka) simpanFokus();
  _lbIndex = (idx + _lbList.length) % _lbList.length;
  const item = _lbList[_lbIndex];

  const lbImg = $('#lbImg');
  const face = !!item.face;
  const photo = lbImg.closest('.lb-photo');
  photo.classList.toggle('is-face', face);

  const setOrientation = () => {
    const portrait = lbImg.naturalHeight > lbImg.naturalWidth;
    photo.classList.toggle('is-portrait', portrait);
    photo.classList.toggle('is-landscape', !portrait);
    $('#lb').classList.toggle('is-member-portrait', face); // semua foto santri (portrait & landscape) memakai bingkai yang sama di HP
  };
  lbImg.style.objectPosition = item.pos || '';
  lbImg.onload = setOrientation;
  lbImg.onerror = () => {
    lbImg.onerror = null;
    lbImg.src = face ? avatar(item.caption || 'Foto') : fotoPlaceholder(item.caption || 'Foto Angkatan');
  };
  lbImg.src = cdn(item.src, 1600) || (face ? avatar(item.caption || 'Foto') : fotoPlaceholder(item.caption || 'Foto Angkatan'));
  if (lbImg.complete) setOrientation();
  lbImg.alt = item.caption || 'Foto Angkatan';
  $('#lbTitle').textContent = item.caption;
  $('#lbMeta').textContent = [item.kategori, item.lokasi, item.tanggal].filter(Boolean).join(' · ');
  $('#lbCounter').textContent = `Foto ${_lbIndex + 1} dari ${_lbList.length}`;

  // Update active thumbnail
  $$('.lb-thumb').forEach((thumb, i) => {
    thumb.classList.toggle('on', i === _lbIndex);
    if (i === _lbIndex) thumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  });

  $('#lb').classList.add('on');
  $('#lb').setAttribute('aria-hidden', 'false');
  syncScrollLock();
  if (!sudahTerbuka) requestAnimationFrame(() => { const f = daftarFokus($('#lb')); (f[0] || $('#lbX')).focus(); });
}

function closeLightbox() {
  $('#lb').classList.remove('on');
  $('#lb').setAttribute('aria-hidden', 'true');
  syncScrollLock();
  pulihkanFokus();
}

$('#lbX').onclick = closeLightbox;
$('#lbP').onclick = e => { e.stopPropagation(); showLightbox(_lbIndex - 1); };
$('#lbN').onclick = e => { e.stopPropagation(); showLightbox(_lbIndex + 1); };
$('#lb').onclick = e => {
  if (e.target.id === 'lb' || e.target.classList.contains('lb-stage')) closeLightbox();
};

/* Keyboard Navigation */
window.addEventListener('keydown', e => {
  if ($('#lb').classList.contains('on')) {
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') showLightbox(_lbIndex + 1);
    if (e.key === 'ArrowLeft') showLightbox(_lbIndex - 1);
    if (e.key === 'Tab') jebakFokus($('#lb'), e);
    return;
  }
  if (modal.classList.contains('on')) {
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Tab') jebakFokus(modal, e);
  }
});

/* Chip Filters Helper */
function renderChips(container, categories, callback) {
  container.innerHTML = categories.map((cat, i) => `
    <button class="chip-btn ${i === 0 ? 'on' : ''}" data-cat="${esc(cat)}">${esc(cat)}</button>
  `).join('');

  container.onclick = e => {
    const btn = e.target.closest('.chip-btn');
    if (!btn) return;
    container.querySelectorAll('.chip-btn').forEach(b => b.classList.toggle('on', b === btn));
    callback(btn.dataset.cat);
  };
}

/* Initial reveal observation */
document.querySelectorAll('h1, h2, .sec-desc, .about-frame, .phead .wrap > *').forEach(el => el.classList.add('rv'));
observe();