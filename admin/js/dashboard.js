/* HALAMAN DASHBOARD: sapaan, statistik, aktivitas terbaru, pintasan. */
Pages.dashboard = function (el) {
  var g = function (k) { return Store.get(k) || []; };
  var santri = g('santri'), putra = santri.filter(function (s) { return s.sisi === 'ikhwan'; }).length;
  var org = g('organisasi'), orgPutra = org.filter(function (o) { return o.sayap === 'ikhwan'; }).length;
  var A = Store.get('angkatan'), P = Store.get('pengaturan');
  var stats = [
    ['users', 'Total Santri', santri.length, putra + ' putra · ' + (santri.length - putra) + ' putri', 'santri/ikhwan'],
    ['org', 'Pengurus Organisasi', org.length, orgPutra + ' ikhwan · ' + (org.length - orgPutra) + ' akhwat', 'organisasi/ikhwan'],
    ['image', 'Total Galeri', g('galeri').length, g('kategoriGaleri').length + ' kategori', 'galeri'],
    ['cap', 'Wali Kelas', g('wali').length, 'pendamping angkatan', 'beranda']
  ];
  var quick = [['home', 'Edit beranda', '#beranda'], ['image', 'Tambah foto galeri', '#galeri'], ['users', 'Kelola santri putri', '#santri/akhwat'], ['set', 'Pengaturan', '#pengaturan']];
  var akt = g('aktivitas');
  el.innerHTML = '<div class="hello card"><div><h2>Halo, ' + esc(P.namaAdmin || 'Admin') + ' 👋</h2><p class="muted">Kelola konten website ' + esc(A.nama) + ' · ' + esc(A.pesantren) + ' (' + esc(A.tahunMasuk) + '–' + esc(A.tahunLulus) + ').</p></div>' +
    '<a class="btn gold lg" href="#santri/ikhwan">' + ico('plus') + 'Tambah Santri</a></div>' +
    '<div class="stats">' + stats.map(function (s) {
      return '<a class="stat card" href="#' + s[4] + '"><span class="s-ic">' + ico(s[0]) + '</span><span class="muted small">' + s[1] + '</span><strong>' + s[2] + '</strong><span class="small muted">' + esc(s[3]) + '</span><span class="go">' + ico('arrow') + '</span></a>';
    }).join('') + '</div>' +
    '<div class="two"><div class="card"><h3>Aktivitas terbaru</h3><ul class="feed">' +
    (akt.length ? akt.slice(0, 8).map(function (a) { return '<li><span class="dot"></span><div class="f-b"><span>' + esc(a.teks) + '</span><small>' + ico('clock') + esc(tgl(a.waktu)) + '</small></div></li>'; }).join('') : '<li class="muted">Belum ada aktivitas.</li>') +
    '</ul></div>' +
    '<div class="card"><h3>Pintasan</h3><div class="quick">' + quick.map(function (q) { return '<a class="q-item" href="' + q[2] + '">' + ico(q[0]) + '<span>' + q[1] + '</span>' + ico('arrow') + '</a>'; }).join('') + '</div></div></div>';
};
