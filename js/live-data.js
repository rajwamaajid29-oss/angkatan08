/* DATA ONLINE (Firestore). Dimuat sebelum common.js. Menimpa isi variabel data bawaan (SANTRI, GALERI, dst.)
   dengan data terbaru dari dashboard admin. Bila gagal (offline / belum ada data), website tetap memakai js/data/*.js.

   Keamanan: browser pengunjung HANYA meminta dokumen publik lewat batchGet.
   Dokumen internal (aktivitas, komentar, pengaturan) tidak pernah ikut terbaca.

   Performa: permintaan dibuat ASINKRON (fetch), tidak lagi memblokir render.
   Script halaman memakai siap(fn) supaya menunggu data ini tanpa membekukan halaman. */
(function () {
  var PROJECT = 'angkatan-08', API_KEY = 'AIzaSyDFsr5-u1S1s4ty0NjWcP0JPY7HHDMojzA';
  var BASE = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents';
  // Daftar putih dokumen yang memang tampil di website publik.
  var PUBLIK = [
    'angkatan', 'slide', 'perjalanan', 'wali',
    'santri', 'santri_ikhwan', 'santri_akhwat',
    'organisasi', 'organisasi_ikhwan', 'organisasi_akhwat',
    'galeri', 'galeri_ikhwan', 'galeri_akhwat', 'galeri_umum',
    'kategoriGaleri'
  ];
  var BATAS_MS = 8000; // jangan pernah menggantung halaman bila jaringan lambat

  function ganti(arr, src) { arr.length = 0; Array.prototype.push.apply(arr, src); }
  function ada(x) { return Array.isArray(x) && x.length; }
  function abjad(a) { a.sort(function (p, q) { return String(p.nama || '').localeCompare(String(q.nama || ''), 'id', { sensitivity: 'base' }); }); } // urut A-Z menurut nama

  /* Terapkan data Firestore ke variabel data halaman. */
  function terapkan(D) {
    /* Santri & organisasi tersimpan per sisi (santri_ikhwan / santri_akhwat, dst.). Gabungkan; sisi yang belum ada diambil dari dokumen lama. */
    var PECAH = { santri: ['sisi', ['ikhwan', 'akhwat'], 'ikhwan'], organisasi: ['sayap', ['ikhwan', 'akhwat'], 'ikhwan'], galeri: ['kategori', ['ikhwan', 'akhwat', 'umum'], 'umum'] };
    Object.keys(PECAH).forEach(function (k) {
      var f = PECAH[k][0], sides = PECAH[k][1], dflt = PECAH[k][2];
      if (!sides.some(function (s) { return Array.isArray(D[k + '_' + s]); })) return;
      var lama = Array.isArray(D[k]) ? D[k] : [];
      function sisi(s) { return lama.filter(function (r) { var v = String(r[f] || '').toLowerCase(); return (sides.indexOf(v) > -1 ? v : dflt) === s; }); }
      D[k] = sides.reduce(function (acc, s) { return acc.concat(Array.isArray(D[k + '_' + s]) ? D[k + '_' + s] : sisi(s)); }, []);
    });

    if (D.angkatan && typeof ANGKATAN !== 'undefined') Object.assign(ANGKATAN, D.angkatan);
    if (ada(D.wali) && typeof WALI !== 'undefined') ganti(WALI, D.wali);
    if (ada(D.santri)) {
      if (typeof SANTRI !== 'undefined') { ganti(SANTRI, D.santri.filter(function (s) { return s.sisi !== 'akhwat'; })); abjad(SANTRI); }
      if (typeof SANTRIWATI !== 'undefined') { ganti(SANTRIWATI, D.santri.filter(function (s) { return s.sisi === 'akhwat'; })); abjad(SANTRIWATI); }
    }
    if (Array.isArray(D.galeri) && typeof GALERI !== 'undefined') {
      ganti(GALERI, D.galeri);
      if (ada(D.kategoriGaleri) && typeof KATEGORI_GALERI !== 'undefined') ganti(KATEGORI_GALERI, ['Semua'].concat(D.kategoriGaleri.filter(function (k) { return k !== 'Umum'; })));
    }
    if (ada(D.organisasi) && typeof OSIS !== 'undefined') {
      Object.keys(OSIS).forEach(function (sayap) {
        var rows = D.organisasi.filter(function (r) { return r.sayap === sayap; });
        var pembina = rows.filter(function (r) { return r.bagian === 'Pembina'; })[0];
        var inti = rows.filter(function (r) { return r.bagian === 'Inti'; });
        if (!pembina || inti.length < 4) return; // struktur belum lengkap: pakai data bawaan agar bagan tidak rusak
        var bidang = [], idx = {};
        rows.forEach(function (r) {
          if (r.bagian === 'Pembina' || r.bagian === 'Inti') return;
          if (!(r.bagian in idx)) { idx[r.bagian] = bidang.length; bidang.push({ nama: r.bagian, anggota: [] }); }
          bidang[idx[r.bagian]].anggota.push(r);
        });
        OSIS[sayap].pembina = pembina; OSIS[sayap].inti = inti; OSIS[sayap].bidang = bidang;
      });
    }

    /* Foto header / slider beranda (dashboard: Foto Header) */
    if (ada(D.slide) && typeof ANGKATAN !== 'undefined') {
      var sl = D.slide.filter(function (x) { return x && x.src; }).map(function (x) { return { src: x.src, alt: x.alt || '' }; });
      if (sl.length) ANGKATAN.slides = sl;
    }

    /* Perjalanan 3 tahun (dashboard: Kelola Perjalanan) */
    if (ada(D.perjalanan) && typeof ANGKATAN !== 'undefined') {
      ANGKATAN.perjalanan = D.perjalanan.slice().sort(function (a, b) { return (+a.tahun || 0) - (+b.tahun || 0); }).map(function (p) {
        return { tahun: p.tahun, judul: p.judul || '', teks: p.teks || '', detail: p.detail || '', highlight: p.highlight || '', fotos: [p.foto1, p.foto2].filter(Boolean) };
      });
    }
  }

  /* Helper untuk script halaman: jalankan fn setelah data siap (atau langsung bila gagal). */
  window.siap = function (fn) {
    (window.dataSiap || Promise.resolve()).then(fn, fn);
  };
  window.siap.data = function () { return window.dataSiap || Promise.resolve(); };

  function ambil() {
    if (!window.fetch) return Promise.resolve(null);
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, BATAS_MS);
    return fetch(BASE + ':batchGet?key=' + API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        documents: PUBLIK.map(function (k) { return 'projects/' + PROJECT + '/databases/(default)/documents/x8/' + k; })
      }),
      signal: ctrl ? ctrl.signal : undefined,
      cache: 'no-store'
    }).then(function (r) {
      clearTimeout(timer);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).catch(function (e) {
      clearTimeout(timer);
      console.warn('Data online tidak dimuat, memakai data bawaan.', e);
      return null;
    });
  }

  window.dataSiap = ambil().then(function (rows) {
    if (!Array.isArray(rows)) return;
    var D = {};
    rows.forEach(function (r) {
      if (!r || !r.found || !r.found.fields || !r.found.fields.json) return;
      try { D[r.found.name.split('/').pop()] = JSON.parse(r.found.fields.json.stringValue); } catch (e) { /* lewati dokumen rusak */ }
    });
    try { terapkan(D); } catch (e) { console.warn('Sebagian data online dilewati.', e); }
  });
})();
