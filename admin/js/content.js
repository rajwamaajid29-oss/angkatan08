/* KONTEN: data awal (diambil dari js/data/*.js website publik), konfigurasi tiap menu, dan halamannya.
   Struktur field SAMA dengan website publik (nama, kelas, alamat, hobi, lanjut, citaCita, quote, foto, dst.). */
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function withId(a) { return clone(a).map(function (x) { x.id = Store.uid(); return x; }); }

var Seeds = {
  angkatan: function () { return clone(ANGKATAN); },
  wali: function () { return withId(WALI); },
  santri: function () {
    return withId(SANTRI).map(function (s) { s.sisi = 'ikhwan'; return s; })
      .concat(withId(SANTRIWATI).map(function (s) { s.sisi = 'akhwat'; return s; }));
  },
  organisasi: function () {
    var o = [];
    Object.keys(OSIS).forEach(function (sayap) {
      var w = OSIS[sayap];
      function add(bag, p) { o.push({ id: Store.uid(), sayap: sayap, bagian: bag, nama: p.nama, jabatan: p.jabatan, tugas: p.tugas || '', foto: p.foto }); }
      add('Pembina', w.pembina); w.inti.forEach(function (p) { add('Inti', p); });
      w.bidang.forEach(function (b) { b.anggota.forEach(function (p) { add(b.nama, p); }); });
    });
    return o;
  },
  galeri: function () { return withId(GALERI); },
  kategoriGaleri: function () { return KATEGORI_GALERI.filter(function (k) { return k !== 'Semua'; }).concat('Umum'); },
  prestasi: function () { return withId(PRESTASI); },
  perjalanan: function () { return ANGKATAN.perjalanan.map(function (p) { return { id: Store.uid(), tahun: p.tahun, judul: p.judul, teks: p.teks, detail: p.detail, highlight: p.highlight, foto1: (p.fotos || [])[0] || '', foto2: (p.fotos || [])[1] || '' }; }); },
  slide: function () { return (ANGKATAN.slides || []).map(function (x) { return { id: Store.uid(), src: x.src, alt: x.alt || '' }; }); },
  komentar: function () {
    var d = new Date().toISOString().slice(0, 10);
    return [
      { id: Store.uid(), nama: 'Alumni Contoh', pesan: 'Webnya keren, jadi kangen masa-masa di pondok!', tanggal: d, status: 'Disetujui' },
      { id: Store.uid(), nama: 'Pengunjung', pesan: 'Boleh minta foto kegiatan Study Tour yang lebih lengkap?', tanggal: d, status: 'Menunggu' },
      { id: Store.uid(), nama: 'Anonim', pesan: 'Contoh komentar yang perlu disembunyikan.', tanggal: d, status: 'Disembunyikan' }
    ];
  },
  pengaturan: function () { return { namaAdmin: 'Admin', judulSitus: 'GENERATION X8', deskripsi: 'Website buku kenangan Angkatan ke-8 Pesantren Tahfidz Ar-Rasyid.', email: '' }; },
  aktivitas: function () { return [{ teks: 'Dashboard dibuka pertama kali, data awal diambil dari website', waktu: new Date().toISOString() }]; }
};

var BIDANG = ['Pembina', 'Inti', 'Keamanan', 'Kebersihan', 'Perpustakaan', 'Rohis', 'Kesehatan', 'IT', 'Kesenian', 'Sains', 'Pramuka'];
var SAYAP = function () { return ['ikhwan', 'akhwat']; };
var CAPTION_FOTO = ['Santriwati (Akhwat)', 'Santri (Ikhwan)', 'Dokumentasi Angkatan'];
var KATEGORI_FOTO = ['Ikhwan', 'Akhwat', 'Umum'];
function uniq(key, n) { var s = {}; (Store.get(key) || []).forEach(function (r) { if (r[n]) s[r[n]] = 1; }); return Object.keys(s); }
function badge(t) { var c = { Disetujui: 'ok', Menunggu: 'wait', Disembunyikan: 'off' }[t] || ''; return '<span class="badge ' + c + '">' + esc(t) + '</span>'; }
function setStatus(st) { return async function (r) { var d = Store.get('komentar').map(function (k) { return k.id === r.id ? Object.assign({}, k, { status: st }) : k; }); if (await simpan('komentar', d, 'Komentar dari ' + r.nama + ' → ' + st)) toast('Status komentar: ' + st); }; }

var CFG = {
  wali: { key: 'wali', label: 'wali kelas', title: 'nama', cols: [{ n: 'nama', l: 'Nama' }, { n: 'jabatan', l: 'Jabatan' }, { n: 'pesan', l: 'Pesan' }],
    fields: [{ n: 'nama', l: 'Nama', req: 1 }, { n: 'jabatan', l: 'Jabatan' }, { n: 'pesan', l: 'Pesan', t: 'textarea' }, { n: 'deskripsi', l: 'Deskripsi', t: 'textarea' }, { n: 'foto', l: 'Foto', t: 'foto' }] },
  santri: { key: 'santri', label: 'santri', title: 'nama', sort: 'nama', addLabel: 'Tambah Santri', defaults: function () { return { sisi: 'ikhwan', kelas: '9.1' }; },
    filter: { n: 'sisi', l: 'sisi', opts: SAYAP },
    cols: [{ n: 'nama', l: 'Nama' }, { n: 'sisi', l: 'Sisi' }, { n: 'kelas', l: 'Kelas' }, { n: 'alamat', l: 'Alamat' }, { n: 'lanjut', l: 'Lanjut ke' }],
    fields: [{ n: 'nama', l: 'Nama lengkap', req: 1 }, { n: 'sisi', l: 'Sisi', t: 'select', opts: SAYAP }, { n: 'kelas', l: 'Kelas (9.1 / 9.2 / 9)' }, { n: 'alamat', l: 'Alamat' }, { n: 'hobi', l: 'Hobi' }, { n: 'lanjut', l: 'Melanjutkan ke' }, { n: 'citaCita', l: 'Cita-cita' }, { n: 'quote', l: 'Quote', t: 'textarea' }, { n: 'foto', l: 'Foto', t: 'foto' }] },
  organisasi: { key: 'organisasi', label: 'pengurus', title: 'nama', addLabel: 'Tambah Pengurus',
    guardDelete: function (r, data) { // bagan OSIS di website hanya tampil jika tiap sayap punya 1 Pembina dan min. 4 Inti
      if (r.bagian !== 'Pembina' && r.bagian !== 'Inti') return '';
      var sisa = data.filter(function (x) { return x.id !== r.id && x.sayap === r.sayap; });
      if (r.bagian === 'Pembina' && !sisa.some(function (x) { return x.bagian === 'Pembina'; })) return 'Sayap ' + r.sayap + ' harus punya Pembina. Edit orangnya saja, jangan dihapus.';
      if (r.bagian === 'Inti' && sisa.filter(function (x) { return x.bagian === 'Inti'; }).length < 4) return 'Pengurus Inti ' + r.sayap + ' minimal 4 orang. Edit orangnya saja, jangan dihapus.';
      return '';
    }, defaults: function () { return { sayap: 'ikhwan', bagian: 'Inti' }; },
    filter: { n: 'sayap', l: 'sayap', opts: SAYAP },
    cols: [{ n: 'nama', l: 'Nama' }, { n: 'jabatan', l: 'Jabatan' }, { n: 'bagian', l: 'Bagian' }, { n: 'sayap', l: 'Sayap' }],
    fields: [{ n: 'sayap', l: 'Sayap OSIS', t: 'select', opts: SAYAP }, { n: 'bagian', l: 'Bagian (Pembina / Inti / nama bidang)', req: 1, list: function () { return BIDANG; } }, { n: 'jabatan', l: 'Jabatan', req: 1 }, { n: 'nama', l: 'Nama', req: 1 }, { n: 'tugas', l: 'Tugas', t: 'textarea' }, { n: 'foto', l: 'Foto', t: 'foto' }] },
  galeri: { key: 'galeri', label: 'foto', title: 'caption', addLabel: 'Tambah Foto', defaults: function () { return { caption: 'Dokumentasi Angkatan', kategori: 'Umum', w: 1280, h: 960 }; },
    filter: { n: 'kategori', l: 'kategori', opts: function () { return KATEGORI_FOTO; } },
    cols: [{ n: 'caption', l: 'Caption' }, { n: 'kategori', l: 'Kategori' }],
    fields: [{ n: 'src', l: 'Foto', t: 'foto', req: 1 },
      { n: 'caption', l: 'Caption', t: 'select', req: 1, opts: function () { return CAPTION_FOTO; } },
      { n: 'kategori', l: 'Kategori', t: 'select', req: 1, opts: function () { return KATEGORI_FOTO; } },
      { n: 'w', t: 'hidden', num: 1 }, { n: 'h', t: 'hidden', num: 1 }] },
  prestasi: { key: 'prestasi', label: 'prestasi', title: 'nama', addLabel: 'Tambah Prestasi', defaults: function () { return { tahun: new Date().getFullYear() }; },
    cols: [{ n: 'nama', l: 'Prestasi' }, { n: 'penerima', l: 'Peraih' }, { n: 'kategori', l: 'Kategori' }, { n: 'tingkat', l: 'Tingkat' }, { n: 'tahun', l: 'Tahun' }],
    fields: [{ n: 'nama', l: 'Nama prestasi', req: 1, full: 1 }, { n: 'penerima', l: 'Peraih', req: 1 }, { n: 'kategori', l: 'Kategori', req: 1, list: function () { return uniq('prestasi', 'kategori'); } }, { n: 'tingkat', l: 'Tingkat', list: function () { return ['Tingkat Nasional', 'Tingkat Provinsi', 'Tingkat Kabupaten/Kota', 'Tingkat Sekolah']; } }, { n: 'tahun', l: 'Tahun', t: 'number', req: 1 }, { n: 'deskripsi', l: 'Deskripsi', t: 'textarea' }, { n: 'foto', l: 'Foto', t: 'foto' }] },
  komentar: { key: 'komentar', label: 'komentar', title: 'nama', addLabel: 'Tambah Komentar', defaults: function () { return { status: 'Menunggu', tanggal: new Date().toISOString().slice(0, 10) }; },
    filter: { n: 'status', l: 'status', opts: function () { return ['Menunggu', 'Disetujui', 'Disembunyikan']; } },
    cols: [{ n: 'nama', l: 'Nama' }, { n: 'pesan', l: 'Komentar' }, { n: 'status', l: 'Status', r: function (r) { return badge(r.status); } }, { n: 'tanggal', l: 'Tanggal' }],
    fields: [{ n: 'nama', l: 'Nama', req: 1 }, { n: 'status', l: 'Status', t: 'select', opts: function () { return ['Menunggu', 'Disetujui', 'Disembunyikan']; } }, { n: 'pesan', l: 'Komentar', t: 'textarea', req: 1 }, { n: 'tanggal', l: 'Tanggal', t: 'date' }],
    extra: [{ l: 'Setujui', fn: setStatus('Disetujui') }, { l: 'Sembunyikan', fn: setStatus('Disembunyikan') }] }
};

CFG.perjalanan = { key: 'perjalanan', label: 'tahun perjalanan', title: 'judul', addLabel: 'Tambah Tahun', defaults: function () { return { tahun: new Date().getFullYear() }; },
  cols: [{ n: 'tahun', l: 'Tahun' }, { n: 'judul', l: 'Judul' }, { n: 'highlight', l: 'Sorotan' }],
  fields: [{ n: 'tahun', l: 'Tahun', t: 'number', req: 1 }, { n: 'judul', l: 'Judul', req: 1 }, { n: 'highlight', l: 'Sorotan (label kecil)' }, { n: 'teks', l: 'Cerita singkat', t: 'textarea' }, { n: 'detail', l: 'Fokus tahun ini', t: 'textarea' }, { n: 'foto1', l: 'Foto 1', t: 'foto' }, { n: 'foto2', l: 'Foto 2', t: 'foto' }] };

function geserList(key, d) { return async function (r) {
  var a = Store.get(key).slice(), i = a.map(function (x) { return x.id; }).indexOf(r.id), j = i + d;
  if (i < 0 || j < 0 || j >= a.length) return; var t = a[i]; a[i] = a[j]; a[j] = t;
  await simpan(key, a, 'Memindahkan urutan: ' + (r.label || r.alt || ''));
}; }
CFG.slide = { key: 'slide', label: 'foto header', title: 'alt', addLabel: 'Tambah Foto Header',
  cols: [{ n: 'alt', l: 'Keterangan foto' }],
  extra: [{ l: '↑', fn: geserList('slide', -1) }, { l: '↓', fn: geserList('slide', 1) }],
  fields: [{ n: 'src', l: 'Foto header (disarankan lebar/landscape)', t: 'foto', req: 1 }, { n: 'alt', l: 'Keterangan foto', req: 1, full: 1 }] };

Pages.beranda = function (el) {
  el.innerHTML = '<div id="b1" data-nama="konten beranda"></div>' +
    '<h2 class="sec-t">Foto header (slider paling atas)</h2><div id="b3"></div>' +
    '<h2 class="sec-t">Perjalanan tiga tahun</h2><div id="b4"></div>' +
    '<h2 class="sec-t">Wali kelas pendamping</h2><div id="b2"></div>';
  objForm($('#b1'), [
    { h: 'Hero & identitas angkatan' },
    { s: 'angkatan', n: 'nama', l: 'Judul utama (nama angkatan)', req: 1 }, { s: 'angkatan', n: 'pesantren', l: 'Nama pesantren' },
    { s: 'angkatan', n: 'tagline', l: 'Tagline / deskripsi hero', t: 'textarea' }, { s: 'angkatan', n: 'arti', l: 'Arti angkatan', t: 'textarea' },
    { h: 'Tentang angkatan (dua paragraf cerita)' },
    { s: 'angkatan', n: 'cerita.0', l: 'Paragraf 1', t: 'textarea', rows: 4 }, { s: 'angkatan', n: 'cerita.1', l: 'Paragraf 2', t: 'textarea', rows: 4 },
    { h: 'Foto Tentang Angkatan' },
    { s: 'angkatan', n: 'fotoTentang.0', l: 'Foto 1 (besar, kiri atas)', t: 'foto' }, { s: 'angkatan', n: 'fotoTentang.1', l: 'Foto 2 (kecil, kanan bawah)', t: 'foto' }
  ]);
  crud($('#b3'), CFG.slide);
  crud($('#b4'), CFG.perjalanan);
  crud($('#b2'), CFG.wali);
};
['santri', 'organisasi', 'galeri', 'prestasi', 'komentar'].forEach(function (k) { Pages[k] = function (el) { crud(el, CFG[k]); }; });

/* Cabang sidebar: Santri & Organisasi dipisah Ikhwan (putra) / Akhwat (putri).
   Sisi/sayap & kelas akhwat terisi otomatis dari cabang yang dibuka, jadi tidak ada di form. Foto selalu paling atas. */
var BIDANG_ORG = BIDANG.slice(2);
var INTI_OSIS = /^(ketua|wakil ketua|sekretaris|bendahara)\s+osis$/i;
function jabatanOsis() {
  var j = ['Pembina OSIS', 'Ketua OSIS', 'Wakil Ketua OSIS', 'Sekretaris OSIS', 'Bendahara OSIS'];
  BIDANG_ORG.forEach(function (b) { j.push('Ketua ' + b, 'Sekbid ' + b); });
  return j;
}
/* Bagian (Pembina / Inti / nama bidang) dibaca otomatis dari jabatan */
function bagianDariJabatan(jab) {
  var j = String(jab || '').trim();
  if (/pembina/i.test(j)) return 'Pembina';
  if (INTI_OSIS.test(j)) return 'Inti';
  var cocok = BIDANG_ORG.filter(function (b) { return new RegExp('\\b' + b + '\\b', 'i').test(j); });
  return cocok.length ? cocok[0] : '';
}
function siapkanOrg(vals, row) {
  var b = bagianDariJabatan(vals.jabatan);
  if (!b && row) b = row.bagian;
  if (!b) return 'Jabatan belum dikenali. Pilih dari daftar, mis. "Ketua OSIS", "Ketua Kebersihan", atau "Sekbid Kebersihan".';
  vals.bagian = b;
  return '';
}
[['santri', 'sisi'], ['organisasi', 'sayap']].forEach(function (g) {
  ['ikhwan', 'akhwat'].forEach(function (sisi) {
    Pages[g[0] + '/' + sisi] = function (el) {
      var c = Object.assign({}, CFG[g[0]], { fixed: { n: g[1], v: sisi }, addLabel: (CFG[g[0]].addLabel || 'Tambah') + (sisi === 'ikhwan' ? ' Putra' : ' Putri') });
      c.auto = {}; c.auto[g[1]] = sisi;
      if (g[0] === 'santri') {
        var ikhwan = sisi === 'ikhwan';
        if (!ikhwan) c.auto.kelas = '9';
        c.fields = [{ n: 'foto', l: 'Foto', t: 'foto' }, { n: 'nama', l: 'Nama lengkap', req: 1 }]
          .concat(ikhwan ? [{ n: 'kelas', l: 'Kelas', t: 'select', opts: function () { return ['9.1', '9.2']; } }] : [])
          .concat([{ n: 'alamat', l: 'Alamat' }, { n: 'hobi', l: 'Hobi' }, { n: 'lanjut', l: 'Melanjutkan ke' }, { n: 'citaCita', l: 'Cita-cita' }, { n: 'quote', l: 'Quote', t: 'textarea' }]);
        c.cols = [{ n: 'nama', l: 'Nama' }].concat(ikhwan ? [{ n: 'kelas', l: 'Kelas' }] : []).concat([{ n: 'alamat', l: 'Alamat' }, { n: 'lanjut', l: 'Lanjut ke' }]);
      } else {
        c.fields = [{ n: 'foto', l: 'Foto', t: 'foto' }, { n: 'nama', l: 'Nama', req: 1 },
          { n: 'jabatan', l: 'Jabatan', req: 1, list: jabatanOsis }, { n: 'tugas', l: 'Tugas', t: 'textarea' }];
        c.cols = [{ n: 'nama', l: 'Nama' }, { n: 'jabatan', l: 'Jabatan' }, { n: 'bagian', l: 'Bagian' }];
        c.prepare = siapkanOrg;
      }
      crud(el, c);
    };
  });
});

/* Galeri per sisi untuk admin putra / putri: foto kategori sisinya + foto Umum (Umum tampil di galeri putra DAN putri).
   Kategori dipilih di form: sisinya sendiri atau Umum. */
['ikhwan', 'akhwat'].forEach(function (sisi) {
  Pages['galeri/' + sisi] = function (el) {
    var kat = sisi === 'ikhwan' ? 'Ikhwan' : 'Akhwat', cap = sisi === 'ikhwan' ? 'Santri (Ikhwan)' : 'Santriwati (Akhwat)';
    var pilih = function () { return [kat, 'Umum']; };
    var c = Object.assign({}, CFG.galeri, { scope: { n: 'kategori', vals: [kat, 'Umum'] },
      filter: { n: 'kategori', l: 'kategori', opts: pilih },
      addLabel: 'Tambah Foto',
      defaults: function () { return { caption: cap, kategori: kat, w: 1280, h: 960 }; },
      cols: [{ n: 'caption', l: 'Caption' }, { n: 'kategori', l: 'Kategori' }] });
    c.fields = CFG.galeri.fields.map(function (f) {
      if (f.n === 'caption') return Object.assign({}, f, { opts: function () { return [cap, 'Dokumentasi Angkatan']; } });
      if (f.n === 'kategori') return Object.assign({}, f, { opts: pilih });
      return f;
    });
    crud(el, c);
  };
});

Pages.pengaturan = function (el) {
  el.innerHTML = '<div id="p1" data-nama="pengaturan"></div><div class="card" id="p2"><h3>Data dashboard</h3><p class="muted">Data tersimpan di browser ini (localStorage). Ekspor untuk cadangan atau memindahkan data.</p>' +
    '<div class="bar"><button class="btn" id="exp">Ekspor JSON</button><label class="btn up">Impor JSON<input type="file" id="imp" accept=".json,application/json" hidden></label><button class="btn danger" id="rst">Reset ke data website</button></div></div>';
  objForm($('#p1'), [
    { h: 'Informasi website' }, { s: 'pengaturan', n: 'judulSitus', l: 'Judul website' }, { s: 'pengaturan', n: 'email', l: 'Email kontak', t: 'email' },
    { s: 'pengaturan', n: 'deskripsi', l: 'Deskripsi website', t: 'textarea' },
    { s: 'angkatan', n: 'sosmed.instagram', l: 'Instagram (URL)' }, { s: 'angkatan', n: 'sosmed.tiktok', l: 'TikTok (URL)' }, { s: 'angkatan', n: 'sosmed.youtube', l: 'YouTube (URL)' },
    { h: 'Informasi angkatan' }, { s: 'angkatan', n: 'angkatanKe', l: 'Angkatan ke-', t: 'number' }, { s: 'angkatan', n: 'tahunMasuk', l: 'Tahun masuk', t: 'number' }, { s: 'angkatan', n: 'tahunLulus', l: 'Tahun lulus', t: 'number' },
    { h: 'Dashboard' }, { s: 'pengaturan', n: 'namaAdmin', l: 'Nama admin' }
  ], function () { setWho(); });
  $('#exp').onclick = function () {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(Store.snapshot(), null, 2)], { type: 'application/json' }));
    a.download = 'x8-admin-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); URL.revokeObjectURL(a.href); toast('Cadangan diunduh.');
  };
  $('#imp').onchange = function () {
    var f = this.files[0]; if (!f) return; var r = new FileReader();
    r.onload = async function () {
      try { var o = JSON.parse(r.result); if (!o || typeof o !== 'object' || !o.santri) throw 0;
        if (!(await Modal.confirm('Data saat ini akan diganti dengan isi file. Lanjutkan?', 'Impor'))) return;
        await Store.restore(o); toast('Impor berhasil.'); setTimeout(function () { location.reload(); }, 600);
      } catch (e) { toast('File bukan cadangan dashboard yang valid.', false); }
    }; r.readAsText(f);
  };
  $('#rst').onclick = async function () {
    if (await Modal.confirm('Semua data di dashboard (termasuk data online di Firestore) akan dihapus dan dikembalikan ke isi file js/data bawaan. Lanjutkan?', 'Reset')) { await Store.reset(); location.reload(); }
  };
};

/* Kelola Admin (hanya superadmin). Akun login dibuat di Firebase Console > Authentication; di sini email itu diberi peran. */
Pages.admin = function (el) {
  if (!(window.FirebaseAdapter && window.FirebaseAuth)) { el.innerHTML = '<div class="card"><h3>Kelola Admin</h3><p class="muted">Hanya tersedia saat terhubung ke Firebase (mode online).</p></div>'; return; }
  var LBL = { super: 'Superadmin (satu-satunya)', ikhwan: 'Admin Putra (Ikhwan)', akhwat: 'Admin Putri (Akhwat)' };
  var OPT = ['ikhwan', 'akhwat'].map(function (k) { return LBL[k]; }), root = (window.SUPER_EMAILS || []).map(function (x) { return x.toLowerCase(); });
  function kode(l) { return Object.keys(LBL).filter(function (k) { return LBL[k] === l; })[0]; }
  async function draw() {
    el.innerHTML = '<div class="card"><p class="muted">Memuat…</p></div>';
    var list; try { list = await FirebaseAdapter.listAdmins(); } catch (e) { el.innerHTML = '<div class="card">Gagal memuat daftar admin: ' + esc(e.message) + '</div>'; return; }
    list = list.filter(function (a) { return root.indexOf(a.email) < 0 && a.role !== 'super'; }).sort(function (a, b) { return a.email.localeCompare(b.email); });
    var rows = root.map(function (e) { return { email: e, role: 'super', lock: 1 }; }).concat(list);
    el.innerHTML = '<div class="card"><h3>Peran admin</h3><p class="muted">Superadmin mengelola semua menu. Admin Putra hanya Santri &amp; Organisasi sisi putra, Admin Putri hanya sisi putri. Batasan ini dijaga oleh aturan keamanan Firestore, bukan hanya tampilan.</p>' +
      '<p class="muted small"><b>Cara menambah:</b> klik Tambah Admin, isi email, password, dan peran. Akun login langsung dibuat. Kalau emailnya sudah punya akun, kosongkan saja password dan hanya perannya yang didaftarkan.</p>' +
      '<div class="bar"><button class="btn gold" id="adAdd">' + ico('plus') + 'Tambah Admin</button></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Email</th><th>Peran</th><th class="r">Aksi</th></tr></thead><tbody>' +
      rows.map(function (a) {
        return '<tr><td class="c-main" data-l="Email">' + esc(a.email) + '</td><td data-l="Peran"><span class="role-badge ' + (a.role === 'super' ? 'super' : '') + '">' + esc(LBL[a.role] || a.role) + '</span></td><td class="r acts">' +
          (a.lock ? '<span class="muted small">Superadmin utama</span>' : '<button class="btn sm" data-ed="' + esc(a.email) + '">' + ico('edit') + 'Ubah</button><button class="btn sm danger" data-del="' + esc(a.email) + '">' + ico('trash') + 'Hapus</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    $('#adAdd', el).onclick = function () { form(null); };
    el.onclick = async function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ed) form(list.filter(function (x) { return x.email === b.dataset.ed; })[0]);
      else if (b.dataset.del && await Modal.confirm('Cabut akses admin "' + b.dataset.del + '"? Akun loginnya tidak dihapus, tapi tidak bisa lagi mengubah data.', 'Cabut akses')) {
        try { await FirebaseAdapter.removeAdmin(b.dataset.del); await Store.log('Mencabut akses admin: ' + b.dataset.del); toast('Akses dicabut.'); draw(); } catch (er) { toast('Gagal: ' + er.message, false); }
      }
    };
  }
  function form(row) {
    Modal.open('<h3>' + (row ? 'Ubah' : 'Tambah') + ' admin</h3><form id="adf" class="fgrid">' +
      (row ? '<label class="fld full"><span>Email</span><input name="email" value="' + esc(row.email) + '" readonly></label>' : fieldHTML({ n: 'email', l: 'Email (sama dengan akun login)', t: 'email', req: 1, full: 1 }, '')) +
      (row ? '' : fieldHTML({ n: 'password', l: 'Password (min. 8 karakter, kosongkan jika akun sudah ada)', t: 'password', full: 1 }, '')) +
      fieldHTML({ n: 'role', l: 'Peran', t: 'select', req: 1, full: 1, opts: function () { return OPT; } }, LBL[row ? row.role : 'ikhwan']) +
      '<div class="m-foot full"><button type="button" class="btn" data-close>Batal</button><button class="btn gold">Simpan</button></div></form>');
    $('[data-close]').onclick = Modal.close;
    $('#adf').onsubmit = async function (e) {
      e.preventDefault(); var em = this.elements.email.value.trim().toLowerCase(), r = kode(this.elements.role.value);
      if (!/^\S+@\S+\.\S+$/.test(em)) return toast('Email tidak valid.', false);
      var pw = row ? '' : this.elements.password.value, info = '';
      if (pw && pw.length < 8) return toast('Password minimal 8 karakter.', false);
      if (pw) {
        try { await FirebaseAdapter.createAccount(em, pw); info = ' Akun login dibuat.'; }
        catch (er) {
          var k = er && er.code || '';
          if (k === 'auth/email-already-in-use') info = ' Email sudah punya akun, password tidak diubah.';
          else if (/operation-not-allowed|admin-restricted/.test(k)) return toast('Pembuatan akun dimatikan di Firebase. Aktifkan: Authentication › Settings › User actions › Enable create (sign-up).', false);
          else if (k === 'auth/weak-password') return toast('Password terlalu lemah, pakai yang lebih panjang.', false);
          else if (k === 'auth/invalid-email') return toast('Format email tidak valid.', false);
          else return toast('Gagal membuat akun: ' + (er.message || k), false);
        }
      }
      try { await FirebaseAdapter.setAdmin(em, r); await Store.log((row ? 'Mengubah' : 'Menambah') + ' admin ' + em + ' → ' + LBL[r]); Modal.close(); toast('Admin disimpan.' + info); draw(); }
      catch (er) { toast('Akun' + (info ? ' sudah dibuat, tetapi' : '') + ' peran gagal disimpan: ' + er.message + (info ? ' Coba Tambah Admin lagi dengan email yang sama (password dikosongkan).' : ''), false); }
    };
  }
  draw();
};
