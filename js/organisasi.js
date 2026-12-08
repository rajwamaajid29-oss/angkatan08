
/* ==========================================================================
   GENERATION X8 - ORGANISASI JS (INTERACTIVE & UNSLOPPED)
   ========================================================================== */

/* Tunggu data Firestore siap (asinkron). Bila gagal/timeout, data bawaan tetap dipakai. */
(window.siap || function (fn) { fn(); })(function () {

let activeWing = 'ikhwan';

/* Bila foto gagal dimuat (offline / link rusak), pakai avatar inisial agar tidak kosong */
const FOTO_FALLBACK = `onerror="this.onerror=null;this.src=avatar(this.alt||'?')"`;

/* Foto pengurus: picsum.photos adalah foto stok acak, BUKAN wajah orang tersebut.
   Supaya tidak menampilkan wajah orang lain sebagai santri, foto stok diganti avatar inisial. */
const fotoOrang = p => (!p || !p.foto || /picsum\.photos/i.test(String(p.foto)))
  ? avatar((p && p.nama) || 'Santri')
  : cdn(p.foto, 600);

/* Satu node di bagan: foto bulat, nama, jabatan */
function renderNode(p, size = '', label = p.jabatan) {
  const foto = fotoOrang(p);
  return `
    <div class="ot-node ${size}" data-nama="${esc(p.nama)}" data-jabatan="${esc(p.jabatan)}" data-foto="${esc(foto)}" tabindex="0" role="button" aria-label="Lihat foto ${esc(p.nama)}">
      <img src="${foto}" alt="${esc(p.nama)}" loading="lazy" onerror="avatarCadangan(this)">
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

/* Nama contoh bawaan ("Nama Ketua OSIS", "Nama Pembina OSIS") tidak boleh tampil sebagai pengurus asli.
   Nama dari dashboard tetap dipakai apa adanya; tidak ada data yang dikarang di sini. */
const ORANG_ASLI = p => !!p && !/^nama(\s|$)/i.test(String(p.nama || '').trim());
const orangAsli = list => (list || []).filter(ORANG_ASLI);
function sayapAsli(o) {
  return {
    pembina: ORANG_ASLI(o.pembina) ? o.pembina : null,
    inti: orangAsli(o.inti),
    bidang: (o.bidang || []).map(b => ({ nama: b.nama, anggota: orangAsli(b.anggota) })).filter(b => b.anggota.length)
  };
}
function totalAsli(o) {
  const a = sayapAsli(o);
  return (a.pembina ? 1 : 0) + a.inti.length + a.bidang.reduce((n, b) => n + b.anggota.length, 0);
}

const EMPTY_ORG = `
  <div class="empty-state">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M17 11h5M19.5 8.5v5"/></svg>
    <h4>Data pengurus belum tersedia</h4>
    <p>Struktur ini akan tampil setelah nama dan foto pengurus diisi lewat dashboard admin.</p>
  </div>`;

/* Anggota satu bidang: Ketua bidang paling depan, sisanya urut abjad menurut nama */
const urutAnggota = list => {
  const ketua = list.filter(p => /^ketua/i.test(p.jabatan || ''));
  const lain = list.filter(p => !/^ketua/i.test(p.jabatan || ''))
    .sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || ''), 'id', { sensitivity: 'base' }));
  return [...ketua, ...lain];
};

/* 1. Dua card pilihan */
function renderPicker() {
  const cards = Object.keys(WING_META).map(key => {
    const o = OSIS[key];
    const total = totalAsli(o);
    if (!total) return ''; // sayap yang masih data contoh tidak ditampilkan
    return `
      <a class="org-card rv" href="#${key}" data-key="${key}" aria-label="Buka struktur ${esc(o.label)}">
        <img src="${(!o.foto || /picsum\.photos/i.test(String(o.foto))) ? fotoPolos() : cdn(o.foto, 1200)}" alt="" loading="lazy" onerror="fotoCadangan(this)">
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
  }).filter(Boolean).join('');
  html($('#orgCards'), cards || EMPTY_ORG);
}

/* 2. Struktur satu sayap */
function renderOrg(wingKey) {
  activeWing = wingKey;
  const o = OSIS[wingKey];
  if (!o) return;

  $('#orgJudul').textContent = o.judul;
  const a = sayapAsli(o);
  const total = (a.pembina ? 1 : 0) + a.inti.length + a.bidang.reduce((n, b) => n + b.anggota.length, 0);

  if (!total) {
    $('#orgDesc').textContent = 'Data pengurus sedang dilengkapi.';
    html($('#orgTree'), EMPTY_ORG);
    return;
  }

  $('#orgDesc').textContent = o.deskripsi;

  /* Bagan inti butuh 4 orang. Bila belum lengkap, tampilkan daftar orang yang benar-benar ada. */
  if (a.inti.length < 4) {
    html($('#orgTree'), `
      <div class="ot-bidang">
        <div class="ot-col">
          <div class="ot-chip">Pengurus</div>
          <div class="ot-people">${[...(a.pembina ? [a.pembina] : []), ...a.inti].map(p => renderNode(p, '', p.jabatan)).join('')}</div>
        </div>
        ${a.bidang.map(b => `
          <div class="ot-col">
            <div class="ot-chip">${esc(b.nama)}</div>
            <div class="ot-people">${urutAnggota(b.anggota).map(p => renderNode(p, '', String(p.jabatan || '').replace(' ' + b.nama, ''))).join('')}</div>
          </div>`).join('')}
      </div>
    `);
    return;
  }

  const [ketua, wakil, sekretaris, bendahara] = a.inti;
  html($('#orgTree'), `
    ${a.pembina ? `<div class="ot-top">${renderNode(a.pembina, 'xl')}</div><div class="ot-stem ot-stem-pb"></div>` : ''}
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
      ${a.bidang.map(b => `
        <div class="ot-col">
          <div class="ot-chip">${esc(b.nama)}</div>
          <div class="ot-people">${urutAnggota(b.anggota).map(p => renderNode(p, '', String(p.jabatan || '').replace(' ' + b.nama, ''))).join('')}</div>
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
    src: cdn(node.dataset.foto, 1400),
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
});