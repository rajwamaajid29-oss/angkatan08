/* DATA ONLINE (Firestore). Dimuat sebelum common.js. Menimpa isi variabel data bawaan (SANTRI, GALERI, dst.)
   dengan data terbaru dari dashboard admin. Bila gagal (offline / belum ada data), website tetap memakai js/data/*.js. */
(function () {
  var PROJECT = 'angkatan-08', API_KEY = 'AIzaSyDFsr5-u1S1s4ty0NjWcP0JPY7HHDMojzA';
  function ganti(arr, src) { arr.length = 0; Array.prototype.push.apply(arr, src); }
  function ada(x) { return Array.isArray(x) && x.length; }
  function abjad(a) { a.sort(function (p, q) { return String(p.nama || '').localeCompare(String(q.nama || ''), 'id', { sensitivity: 'base' }); }); } // urut A-Z menurut nama

  try {
    var x = new XMLHttpRequest();
    x.open('GET', 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/x8?pageSize=100&key=' + API_KEY, false);
    x.send();
    if (x.status !== 200) return;
    var D = {};
    (JSON.parse(x.responseText).documents || []).forEach(function (d) {
      try { D[d.name.split('/').pop()] = JSON.parse(d.fields.json.stringValue); } catch (e) { /* lewati dokumen rusak */ }
    });

    if (D.angkatan && typeof ANGKATAN !== 'undefined') Object.assign(ANGKATAN, D.angkatan);
    if (ada(D.wali) && typeof WALI !== 'undefined') ganti(WALI, D.wali);
    if (ada(D.santri)) {
      if (typeof SANTRI !== 'undefined') { ganti(SANTRI, D.santri.filter(function (s) { return s.sisi !== 'akhwat'; })); abjad(SANTRI); }
      if (typeof SANTRIWATI !== 'undefined') { ganti(SANTRIWATI, D.santri.filter(function (s) { return s.sisi === 'akhwat'; })); abjad(SANTRIWATI); }
    }
    if (Array.isArray(D.prestasi) && typeof PRESTASI !== 'undefined') ganti(PRESTASI, D.prestasi);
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
  } catch (e) { console.warn('Data online tidak dimuat, memakai data bawaan.', e); }
})();
