/* HALAMAN DASHBOARD: statistik, ringkasan, aktivitas terbaru. */
Pages.dashboard = function (el) {
  var g = function (k) { return Store.get(k) || []; };
  var santri = g('santri'), putra = santri.filter(function (s) { return s.sisi === 'ikhwan'; }).length;
  var A = Store.get('angkatan'), P = Store.get('pengaturan');
  var stats = [
    ['Total Santri', santri.length, putra + ' putra · ' + (santri.length - putra) + ' putri', 'santri'],
    ['Total Galeri', g('galeri').length, g('kategoriGaleri').length + ' kategori', 'galeri'],
    ['Total Organisasi', g('organisasi').length, 'pengurus OSIS Ikhwan & Akhwat', 'organisasi']
  ];
  var akt = g('aktivitas');
  el.innerHTML = '<div class="hello card"><div><h2>Halo, ' + esc(P.namaAdmin || 'Admin') + ' 👋</h2><p class="muted">Kelola konten website ' + esc(A.nama) + ' · ' + esc(A.pesantren) + ' (' + esc(A.tahunMasuk) + '–' + esc(A.tahunLulus) + ').</p></div><a class="btn gold" href="#santri">+ Tambah Santri</a></div>' +
    '<div class="stats">' + stats.map(function (s) { return '<a class="stat card" href="#' + s[3] + '"><span class="muted small">' + s[0] + '</span><strong>' + s[1] + '</strong><span class="small">' + esc(s[2]) + '</span></a>'; }).join('') + '</div>' +
    '<div class="two"><div class="card"><h3>Aktivitas terbaru</h3><ul class="feed">' + (akt.length ? akt.slice(0, 8).map(function (a) { return '<li><span>' + esc(a.teks) + '</span><small class="muted">' + esc(tgl(a.waktu)) + '</small></li>'; }).join('') : '<li class="muted">Belum ada aktivitas.</li>') + '</ul></div>' +
    '<div class="card"><h3>Pintasan</h3><div class="quick"><a class="btn" href="#beranda">Edit beranda</a><a class="btn" href="#galeri">Tambah foto</a><a class="btn" href="#pengaturan">Pengaturan</a></div></div></div>';
};
