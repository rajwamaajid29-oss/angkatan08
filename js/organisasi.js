
/* ==========================================================================
   GENERATION X8 - ORGANISASI JS (INTERACTIVE & UNSLOPPED)
   ========================================================================== */

let activeWing = 'ikhwan';

/* Bila foto gagal dimuat (offline / link rusak), pakai avatar inisial agar tidak kosong */
const FOTO_FALLBACK = `onerror="this.onerror=null;this.src=avatar(this.alt||'?')"`;

/* Satu node di bagan: foto bulat, nama, jabatan */
function renderNode(p, size = '', label = p.jabatan) {
  return `
    <div class="ot-node ${size}" data-nama="${esc(p.nama)}" data-jabatan="${esc(p.jabatan)}" data-foto="${esc(p.foto)}" tabindex="0" role="button" aria-label="Lihat foto ${esc(p.nama)}">
      <img src="${p.foto}" alt="${esc(p.nama)}" loading="lazy" onerror="this.onerror=null;this.src=avatar(this.alt)">
      <div class="ot-text">
        <strong>${esc(p.nama)}</strong>
        <span>${esc(label)}</span>
      </div>
    </div>`;
}

const WING_META = {
  ikhwan: { badge: 'Santri Ikhwan', cta: 'Lihat struktur' },
  akhwat: { badge: 'Santriwati Akhwat', cta: 'Lihat struktur' }
};

/* 1. Dua card pilihan */
function renderPicker() {
  html($('#orgCards'), Object.keys(WING_META).map(key => {
    const o = OSIS[key];
    const total = o.inti.length + o.bidang.reduce((n, b) => n + b.anggota.length, 0);
    return `
      <a class="org-card rv" href="#${key}" data-key="${key}" aria-label="Buka struktur ${esc(o.label)}">
        <img src="${o.foto}" alt="" loading="lazy" onerror="this.onerror=null;this.src=avatar('OSIS')">
        <div class="org-card-shade"></div>
        <div class="org-card-body">
          <span class="org-card-tag">${WING_META[key].badge}</span>
          <h3>${esc(o.label)}</h3>
          <p>${esc(o.deskripsi)}</p>
          <span class="org-card-cta">${WING_META[key].cta} · ${total} pengurus
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
          </span>
        </div>
      </a>`;
  }).join(''));
}

/* Anggota satu bidang: Ketua bidang paling depan, sisanya urut abjad menurut nama */
const urutAnggota = list => {
  const ketua = list.filter(p => /^ketua/i.test(p.jabatan || ''));
  const lain = list.filter(p => !/^ketua/i.test(p.jabatan || ''))
    .sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || ''), 'id', { sensitivity: 'base' }));
  return [...ketua, ...lain];
};

/* 2. Struktur satu sayap */
function renderOrg(wingKey) {
  activeWing = wingKey;
  const o = OSIS[wingKey];
  if (!o) return;

  $('#orgJudul').textContent = o.judul;
  $('#orgDesc').textContent = o.deskripsi;

  const [ketua, wakil, sekretaris, bendahara] = o.inti;
  html($('#orgTree'), `
    <div class="ot-top">${renderNode(o.pembina, 'xl')}</div>
    <div class="ot-stem ot-stem-pb"></div>
    <div class="ot-top">${renderNode(ketua, 'xl')}</div>
    <div class="ot-stem"></div>
    <div class="ot-mid">
      <div class="ot-branch">${renderNode(sekretaris, 'lg')}</div>
      <div class="ot-branch">${renderNode(wakil, 'lg')}</div>
      <div class="ot-branch">${renderNode(bendahara, 'lg')}</div>
    </div>
    <div class="ot-stem"></div>
    <div class="ot-bidang-title"><span>Bidang &amp; Divisi</span></div>
    <div class="ot-bidang">
      ${o.bidang.map(b => `
        <div class="ot-col">
          <div class="ot-chip">${esc(b.nama)}</div>
          <div class="ot-people">${urutAnggota(b.anggota).map(p => renderNode(p, '', p.jabatan.replace(` ${b.nama}`, ''))).join('')}</div>
        </div>`).join('')}
    </div>
  `);
}

/* 3. Pindah tampilan lewat hash (#ikhwan / #akhwat) supaya tombol Back browser jalan */
function route() {
  const key = location.hash.replace('#', '');
  const detail = $('#orgDetail');
  const picker = $('#orgPicker');
  if (OSIS[key]) {
    renderOrg(key);
    picker.hidden = true;
    detail.hidden = false;
    $('.phead').hidden = true;
  } else {
    detail.hidden = true;
    picker.hidden = false;
    $('.phead').hidden = false;
  }
  window.scrollTo({ top: 0 });
}

/* Klik foto pengurus -> hanya memperbesar foto (tanpa kartu detail) */
function bukaFoto(node) {
  setupLightbox([{
    src: node.dataset.foto,
    caption: node.dataset.nama,
    kategori: activeWing === 'ikhwan' ? 'OSIS Ikhwan' : 'OSIS Akhwat',
    lokasi: node.dataset.jabatan,
    face: true,
    pos: ''
  }]);
  showLightbox(0);
}

$('#orgTree').addEventListener('click', e => {
  const node = e.target.closest('.ot-node');
  if (node) bukaFoto(node);
});

$('#orgTree').addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const node = e.target.closest('.ot-node');
  if (node) { e.preventDefault(); bukaFoto(node); }
});

$('#orgCards').onclick = e => {
  const card = e.target.closest('.org-card');
  if (card) {
    e.preventDefault();
    if (location.hash === '#' + card.dataset.key) route(); else location.hash = card.dataset.key;
  }
};
$('#orgBack').onclick = () => { location.hash = ''; history.replaceState(null, '', location.pathname); route(); };

window.addEventListener('hashchange', route);
renderPicker();
route();