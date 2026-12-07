/* INTI DASHBOARD: helper UI, modal, notifikasi, mesin CRUD generik, router. */
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function fotoSrc(p) { if (!p) return ''; return /^(https?:|data:|\/\/)/.test(p) ? p : '../' + encodeURI(p); }
function tgl(iso) { try { return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } }
function ico(n) { return '<svg class="ic" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
function cut(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) + '…' : s; }
function getPath(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? '' : a[k]; }, o); }
function setPath(o, p, v) { var k = p.split('.'), l = k.pop(); k.reduce(function (a, x) { return a[x] = a[x] || {}; }, o)[l] = v; }

/* Notifikasi */
function toast(msg, ok) {
  var t = document.createElement('div'); t.className = 'toast ' + (ok === false ? 'err' : 'ok'); t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); }, 3200);
}
async function simpan(key, val, logMsg) {
  try { await Store.save(key, val); }
  catch (e) { toast('Gagal menyimpan: ' + (e && e.message ? e.message : 'periksa koneksi / izin'), false); return false; }
  if (logMsg) { try { await Store.log(logMsg); } catch (e) { console.warn('Log aktivitas gagal', e); } } // data sudah tersimpan, log gagal bukan error simpan
  return true;
}

/* Foto di Firebase Storage: lacak unggahan yang belum disimpan, hapus file yatim */
var Foto = {
  pending: [],
  isStorage: function (u) { return /^https:\/\/(firebasestorage\.googleapis\.com|[^\/]*firebasestorage\.app)\//.test(u || ''); },
  drop: function (u) { return Foto.isStorage(u) ? Store.removeFile(u) : Promise.resolve(); },
  discard: function () { var p = Foto.pending; Foto.pending = []; p.forEach(Foto.drop); },
  settle: function (keep) { var p = Foto.pending; Foto.pending = []; p.forEach(function (u) { if (keep.indexOf(u) < 0) Foto.drop(u); }); }
};

/* Modal */
var Modal = {
  open: function (html, onClose) { $('#modal').innerHTML = '<button type="button" class="modal-x" data-mx aria-label="Tutup">' + ico('x') + '</button>' + html; $('#modalBg').hidden = false; document.body.classList.add('lock'); Modal._c = onClose; var f = $('#modal input:not([type=hidden]),#modal textarea,#modal select'); if (f && window.innerWidth > 720) f.focus(); },
  close: function () { Foto.discard(); $('#modalBg').hidden = true; document.body.classList.remove('lock'); $('#modal').innerHTML = ''; },
  confirm: function (pesan, labelOk) {
    return new Promise(function (res) {
      Modal.open('<h3>Konfirmasi</h3><p class="muted">' + esc(pesan) + '</p><div class="m-foot"><button class="btn" data-x="0">Batal</button><button class="btn danger" data-x="1">' + esc(labelOk || 'Hapus') + '</button></div>');
      $('#modal').onclick = function (e) { var b = e.target.closest('[data-x]'); if (b) { Modal.close(); res(b.dataset.x === '1'); } };
    });
  }
};
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#modalBg').hidden) Modal.close(); });
document.addEventListener('click', function (e) { if (e.target.id === 'modalBg' || e.target.closest('[data-mx]')) Modal.close(); });

/* Field form */
function fieldHTML(f, v) {
  v = v == null ? '' : v; var n = esc(f.n), req = f.req ? ' required' : '', c = '';
  if (f.t === 'hidden') return '<input type="hidden" name="' + n + '" value="' + esc(v) + '">';
  if (f.t === 'textarea') c = '<textarea name="' + n + '" rows="' + (f.rows || 3) + '"' + req + '>' + esc(v) + '</textarea>';
  else if (f.t === 'select') c = '<select name="' + n + '"' + req + '>' + (function (o) { return v !== '' && o.map(String).indexOf(String(v)) < 0 ? o.concat([v]) : o; })(f.opts()).map(function (o) { return '<option' + (String(o) === String(v) ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
  else if (f.t === 'foto') c = '<div class="foto-f"><img class="prev" src="' + esc(fotoSrc(v)) + '" alt="" onerror="this.style.visibility=\'hidden\'" onload="this.style.visibility=\'visible\'"><div><input name="' + n + '" value="' + esc(v) + '" placeholder="foto/…jpg atau URL"' + req + '><div class="foto-acts" style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn sm up">Unggah foto<input type="file" accept="image/*" hidden></label><button type="button" class="btn sm danger" data-rmfoto>Hapus foto</button></div></div></div>';
  else {
    var list = f.list ? f.list() : null;
    c = '<input name="' + n + '" type="' + (f.t || 'text') + '" value="' + esc(v) + '"' + req + (list ? ' list="dl_' + n + '"' : '') + '>' + (list ? '<datalist id="dl_' + n + '">' + list.map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist>' : '');
  }
  return '<label class="fld' + (f.full || f.t === 'textarea' || f.t === 'foto' ? ' full' : '') + '"><span>' + esc(f.l) + (f.req ? ' *' : '') + '</span>' + c + '</label>';
}
document.addEventListener('change', async function (e) {
  if (!e.target.matches('input[type=file]')) return;
  var input = e.target, file = input.files[0]; if (!file) return;
  var box = input.closest('.foto-f'), form = input.closest('form'), lbl = input.closest('label'), teks = lbl.firstChild.nodeValue;
  if (!/^image\//.test(file.type)) { input.value = ''; return toast('File harus berupa gambar (JPG/PNG).', false); }
  lbl.firstChild.nodeValue = 'Mengunggah…'; lbl.style.pointerEvents = 'none';
  try {
    var r = await Store.upload(file), inp = $('input:not([type=file])', box), pv = $('.prev', box);
    var lama = inp.value; if (Foto.pending.indexOf(lama) > -1) { Foto.pending.splice(Foto.pending.indexOf(lama), 1); Foto.drop(lama); } // ganti foto yang baru diunggah: buang yang sebelumnya
    Foto.pending.push(r.url);
    inp.value = r.url; pv.src = r.url; pv.style.visibility = 'visible';
    if (form && form.elements.w && form.elements.h) { form.elements.w.value = r.w; form.elements.h.value = r.h; }
    toast('Foto siap, klik Simpan untuk menerapkan.');
  } catch (err) {
    var kode = err && err.code || '';
    toast(/unauthorized|unauthenticated/.test(kode) ? 'Tidak punya izin unggah ke Storage. Cek firebase/storage.rules (email admin) lalu Publish ulang.' :
      'Foto gagal diunggah: ' + (err && err.message ? err.message : 'periksa koneksi'), false);
    console.error(err);
  } finally { lbl.firstChild.nodeValue = teks; lbl.style.pointerEvents = ''; input.value = ''; }
});
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-rmfoto]'); if (!b) return;
  var box = b.closest('.foto-f'), inp = $('input:not([type=file])', box), pv = $('.prev', box);
  inp.value = ''; pv.removeAttribute('src'); pv.style.visibility = 'hidden';
  toast('Foto dihapus dari form, klik Simpan untuk menerapkan.');
});
function readForm(form, fields) {
  var o = {}; fields.forEach(function (f) { if (f.h) return; var v = form.elements[f.n].value.trim(); o[f.n] = (f.t === 'number' || f.num) && v !== '' ? Number(v) : v; }); return o;
}

/* Mesin CRUD generik: cfg = {key,title,label,fields,cols,filter,extra,toolbar,addLabel} */
function crud(el, cfg) {
  var q = '', fl = '';
  function rows() {
    var src = (Store.get(cfg.key) || []).slice();
    if (cfg.sort) src.sort(function (a, b) { return String(a[cfg.sort] || '').trim().localeCompare(String(b[cfg.sort] || '').trim(), 'id', { sensitivity: 'base' }); });
    return src.filter(function (r) {
      if (cfg.fixed && r[cfg.fixed.n] !== cfg.fixed.v) return false;
      if (cfg.scope && cfg.scope.vals.indexOf(r[cfg.scope.n]) < 0) return false;
      if (fl && r[cfg.filter.n] !== fl) return false;
      return !q || JSON.stringify(r).toLowerCase().indexOf(q) > -1;
    });
  }
  function draw() {
    var all = (Store.get(cfg.key) || []).filter(function (r) { return (!cfg.fixed || r[cfg.fixed.n] === cfg.fixed.v) && (!cfg.scope || cfg.scope.vals.indexOf(r[cfg.scope.n]) > -1); }), rs = rows();
    var f = cfg.filter && !cfg.fixed ? '<select id="cf"><option value="">Semua ' + esc(cfg.filter.l) + '</option>' + cfg.filter.opts().map(function (o) { return '<option' + (o === fl ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>' : '';
    var tb = (cfg.toolbar || []).map(function (b, i) { return '<button class="btn" data-tb="' + i + '">' + esc(b.l) + '</button>'; }).join('');
    var fotoCol = cfg.fields.filter(function (x) { return x.t === 'foto'; })[0];
    el.innerHTML = '<div class="card"><div class="bar"><div class="search">' + ico('search') + '<input id="cq" type="search" placeholder="Cari…" value="' + esc(q) + '" aria-label="Cari"></div>' + f + tb + '<button class="btn gold" id="cadd">' + ico('plus') + esc(cfg.addLabel || 'Tambah') + '</button></div>' +
      '<span class="count">' + rs.length + ' dari ' + all.length + ' data</span>' +
      '<div class="tbl-wrap"><table><thead><tr>' + (fotoCol ? '<th></th>' : '') + cfg.cols.map(function (c) { return '<th>' + esc(c.l) + '</th>'; }).join('') + '<th class="r">Aksi</th></tr></thead><tbody>' +
      (rs.length ? rs.map(function (r) {
        return '<tr>' + (fotoCol ? '<td class="c-thumb"><img class="thumb" loading="lazy" src="' + esc(fotoSrc(r[fotoCol.n])) + '" alt="" onerror="this.style.opacity=0"></td>' : '') +
          cfg.cols.map(function (c, ci) { return '<td' + (ci === 0 ? ' class="c-main"' : '') + ' data-l="' + esc(c.l) + '">' + (c.r ? c.r(r) : esc(cut(r[c.n], 60))) + '</td>'; }).join('') +
          '<td class="r acts">' + (cfg.extra || []).map(function (x, i) { return '<button class="btn sm" data-ex="' + i + '" data-id="' + r.id + '">' + esc(x.l) + '</button>'; }).join('') +
          '<button class="btn sm" data-ed="' + r.id + '">' + ico('edit') + 'Edit</button><button class="btn sm danger" data-del="' + r.id + '">' + ico('trash') + 'Hapus</button></td></tr>';
      }).join('') : '<tr><td colspan="9" class="empty">' + ico('inbox') + 'Belum ada data yang cocok.</td></tr>') + '</tbody></table></div></div>';
    var s = $('#cq', el); s.oninput = function () { q = s.value.toLowerCase(); var p = s.selectionStart; draw(); var n = $('#cq', el); n.focus(); n.setSelectionRange(p, p); };
    if ($('#cf', el)) $('#cf', el).onchange = function () { fl = this.value; draw(); };
    $('#cadd', el).onclick = function () { form(null); };
  }
  function form(row) {
    var isNew = !row, v = row || (cfg.defaults ? cfg.defaults() : {});
    if (isNew && cfg.fixed) { v = Object.assign({}, v); v[cfg.fixed.n] = cfg.fixed.v; }
    Modal.open('<h3>' + (isNew ? 'Tambah' : 'Edit') + ' ' + esc(cfg.label) + '</h3><form id="mf" class="fgrid">' + cfg.fields.map(function (f) { return fieldHTML(f, v[f.n]); }).join('') +
      '<div class="m-foot full"><button type="button" class="btn" data-close>Batal</button><button class="btn gold">Simpan</button></div></form>');
    $('[data-close]').onclick = Modal.close;
    $('#mf').onsubmit = async function (e) {
      e.preventDefault();
      var vals = readForm(this, cfg.fields), data = Store.get(cfg.key).slice();
      if (cfg.auto) Object.assign(vals, cfg.auto);
      if (cfg.prepare) { var galat = cfg.prepare(vals, row); if (galat) return toast(galat, false); }
      if (isNew) { vals.id = Store.uid(); data.push(vals); }
      else { data = data.map(function (r) { return r.id === row.id ? Object.assign({}, r, vals) : r; }); }
      if (await simpan(cfg.key, data, (isNew ? 'Menambah ' : 'Mengubah ') + cfg.label + ': ' + cut(vals[cfg.title], 40))) {
        var fotos = cfg.fields.filter(function (x) { return x.t === 'foto'; });
        if (!isNew) fotos.forEach(function (x) { if (row[x.n] && row[x.n] !== vals[x.n]) Foto.drop(row[x.n]); });
        Foto.settle(fotos.map(function (x) { return vals[x.n]; })); Modal.close(); toast(cfg.label + ' berhasil ' + (isNew ? 'ditambahkan.' : 'diperbarui.')); draw(); refreshPill(); }
    };
  }
  el.onclick = async function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var data = Store.get(cfg.key), r;
    if (b.dataset.ed) { r = data.filter(function (x) { return x.id === b.dataset.ed; })[0]; if (r) form(r); }
    else if (b.dataset.del) {
      r = data.filter(function (x) { return x.id === b.dataset.del; })[0];
      var gd = r && cfg.guardDelete ? cfg.guardDelete(r, data) : '';
      if (gd) { toast(gd, false); return; }
      if (r && await Modal.confirm('Hapus ' + cfg.label + ' "' + cut(r[cfg.title], 50) + '"? Tindakan ini tidak bisa dibatalkan.')) {
        if (await simpan(cfg.key, data.filter(function (x) { return x.id !== r.id; }), 'Menghapus ' + cfg.label + ': ' + cut(r[cfg.title], 40))) { cfg.fields.forEach(function (x) { if (x.t === 'foto') Foto.drop(r[x.n]); }); toast(cfg.label + ' dihapus.'); draw(); refreshPill(); }
      }
    } else if (b.dataset.ex) {
      r = data.filter(function (x) { return x.id === b.dataset.id; })[0]; if (r) { await cfg.extra[+b.dataset.ex].fn(r); draw(); refreshPill(); }
    } else if (b.dataset.tb) { cfg.toolbar[+b.dataset.tb].fn(draw); }
  };
  draw();
}

/* Form objek tunggal (Beranda, Pengaturan). fields: {s: kunci store, n: path, ...} atau {h: judul bagian} */
function objForm(el, fields, onSaved) {
  el.innerHTML = '<form id="of" class="card fgrid">' + fields.map(function (f) {
    if (f.h) return '<h3 class="full sec-h">' + esc(f.h) + '</h3>';
    return fieldHTML({ n: f.s + '|' + f.n, l: f.l, t: f.t, req: f.req, full: f.full, opts: f.opts, rows: f.rows }, getPath(Store.get(f.s), f.n));
  }).join('') + '<div class="m-foot full"><button class="btn gold">Simpan Perubahan</button></div></form>';
  $('#of', el).onsubmit = async function (e) {
    e.preventDefault(); var form = this, copies = {};
    fields.forEach(function (f) {
      if (f.h) return; copies[f.s] = copies[f.s] || JSON.parse(JSON.stringify(Store.get(f.s)));
      var v = form.elements[f.s + '|' + f.n].value.trim(); setPath(copies[f.s], f.n, f.t === 'number' && v !== '' ? Number(v) : v);
    });
    for (var k in copies) { if (!(await simpan(k, copies[k]))) return; }
    await Store.log('Memperbarui ' + (el.dataset.nama || 'pengaturan')); toast('Perubahan disimpan.'); if (onSaved) onSaved();
  };
}

/* Router */
var Pages = {}, TITLES = { dashboard: 'Dashboard', beranda: 'Kelola Beranda', santri: 'Kelola Santri', organisasi: 'Kelola Organisasi', galeri: 'Kelola Galeri', 'galeri/ikhwan': 'Galeri Putra', 'galeri/akhwat': 'Galeri Putri', prestasi: 'Kelola Prestasi', komentar: 'Kelola Komentar', pengaturan: 'Pengaturan', admin: 'Kelola Admin',
  'santri/ikhwan': 'Santri Putra (Ikhwan)', 'santri/akhwat': 'Santriwati Putri (Akhwat)', 'organisasi/ikhwan': 'Organisasi Ikhwan', 'organisasi/akhwat': 'Organisasi Akhwat' };
/* Peran akun yang sedang masuk: 'super' (semua), 'ikhwan' (putra saja), 'akhwat' (putri saja). Mode lokal = super. */
var ROLE = 'super', USER = '', ROLE_NAME = { super: 'Superadmin', ikhwan: 'Admin Putra', akhwat: 'Admin Putri' };
function can(p) {
  if (ROLE === 'super' || p === 'dashboard') return true;
  var a = p.split('/'); return (a[0] === 'santri' || a[0] === 'organisasi' || a[0] === 'galeri') && a[1] === ROLE;
}
function applyRole() {
  document.body.dataset.role = ROLE;
  $$('#nav a[data-p]').forEach(function (a) { a.hidden = !can(a.dataset.p) || !!(a.dataset.only && a.dataset.only !== ROLE); });
  $$('#nav .nav-group').forEach(function (g) { g.hidden = !$$('.nav-sub a', g).some(function (a) { return !a.hidden; }); });
  $$('#nav .nav-label').forEach(function (l) { var n = l.nextElementSibling, show = false; while (n && !n.classList.contains('nav-label')) { if (!n.hidden) show = true; n = n.nextElementSibling; } l.hidden = !show; });
  var gt = $('#bnav [data-b="3"]'); if (gt) gt.setAttribute('href', ROLE === 'super' ? '#galeri' : '#galeri/' + ROLE); // admin putra/putri: galeri sisinya
  $$('#bnav .bn-i').forEach(function (b) {
    var g = b.dataset.g, href = b.getAttribute('href');
    b.hidden = b.id === 'bnMenu' ? ROLE !== 'super' : g ? !BN_SUB[g].some(function (s) { return can(s[0]); }) : (href ? !can(href.slice(1)) : false);
  });
  $('#roleTag').textContent = ROLE_NAME[ROLE]; var bs = $('.brand small'); if (bs) bs.textContent = ROLE_NAME[ROLE];
}
function setWho() { var n = ROLE === 'super' ? ((Store.get('pengaturan') || {}).namaAdmin || 'Admin') : (USER.split('@')[0] || 'Admin'); $('#who').textContent = n; $('#avatar').textContent = n.trim().charAt(0).toUpperCase() || 'A'; }
function refreshPill() {
  var n = (Store.get('komentar') || []).filter(function (k) { return k.status === 'Menunggu'; }).length, p = $('#pillKom');
  if (!p) return;
  p.hidden = !n; p.textContent = n;
}
function route() {
  var p = location.hash.replace('#', ''); if (!Pages[p]) p = 'dashboard';
  if (!can(p)) { toast('Akunmu tidak punya akses ke halaman itu.', false); p = 'dashboard'; history.replaceState(null, '', '#dashboard'); }
  $$('#nav a').forEach(function (a) { a.classList.toggle('on', a.dataset.p === p); });
  $$('#nav .nav-group').forEach(function (g) { var ada = p.split('/')[0] === g.dataset.g; g.classList.toggle('cur', ada); if (ada) g.classList.add('open'); });
  syncBnav(p); $('#pageTitle').textContent = TITLES[p]; $('#crumb').textContent = p.indexOf('/') > 0 ? TITLES[p.split('/')[0]] + ' › ' + TITLES[p] : 'Admin › ' + TITLES[p]; $('#view').innerHTML = ''; Modal.close(); closeNav();
  Pages[p]($('#view')); window.scrollTo(0, 0);
}
function paintTheme() {
  var l = document.documentElement.getAttribute('data-theme') === 'light', b = $('#themeBtn');
  if (b) b.innerHTML = ico(l ? 'sun' : 'moon');
  var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = l ? '#f3f4f8' : '#0a0e15';
}
function toggleTheme() {
  var l = document.documentElement.getAttribute('data-theme') === 'light', n = l ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', n); try { localStorage.setItem('x8-theme', n); } catch (e) {} paintTheme();
}
/* Navigasi bawah: tandai tab aktif, geser bubble, kelola submenu. Tab yang disembunyikan (sesuai peran) tidak dihitung. */
var BN_GROUP = { santri: 1, organisasi: 2 }, BN_DIRECT = { dashboard: 0, galeri: 3 };
var BN_SUB = { santri: [['santri/ikhwan', 'Putra'], ['santri/akhwat', 'Putri']], organisasi: [['organisasi/ikhwan', 'Putra'], ['organisasi/akhwat', 'Putri']] };
function bnIndex(p) { var g = p.split('/')[0]; if (g in BN_GROUP) return BN_GROUP[g]; if (g in BN_DIRECT) return BN_DIRECT[g]; return 4; }
function bnVis() { return $$('#bnav .bn-i').filter(function (b) { return !b.hidden; }); }
function closePop() { var pop = $('#bnPop'); if (!pop) return; pop.hidden = true; $$('#bnav [data-g]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); }
function syncBnav(p) {
  var bar = $('#bnav'); if (!bar) return; var idx = bnIndex(p), vis = bnVis();
  var cur = vis.filter(function (b) { return +b.dataset.b === idx; })[0] || vis[vis.length - 1], i = vis.indexOf(cur);
  bar.style.setProperty('--n', vis.length); bar.style.setProperty('--i', i); bar.dataset.edge = i === 0 ? 'first' : (i === vis.length - 1 ? 'last' : '');
  $$('#bnav .bn-i').forEach(function (b) { b.classList.toggle('on', b === cur); });
  closePop();
}
document.addEventListener('click', function (e) {
  var menu = e.target.closest('#bnMenu'); if (menu) { closePop(); document.body.classList.add('nav-open'); return; }
  var g = e.target.closest('#bnav [data-g]'), pop = $('#bnPop');
  if (g) {
    var open = !pop.hidden && pop.dataset.g === g.dataset.g; closePop(); if (open) return;
    var subs = BN_SUB[g.dataset.g].filter(function (s) { return can(s[0]); });
    if (subs.length === 1) { location.hash = '#' + subs[0][0]; return; } // admin putra/putri: langsung ke halaman sisinya
    var cur = location.hash.replace('#', '');
    pop.innerHTML = subs.map(function (s) { return '<a href="#' + s[0] + '"' + (s[0] === cur ? ' class="on"' : '') + '>' + s[1] + '</a>'; }).join('');
    pop.dataset.g = g.dataset.g; pop.style.setProperty('--pi', bnVis().indexOf(g)); pop.hidden = false; g.setAttribute('aria-expanded', 'true'); return;
  }
  if (!e.target.closest('#bnPop')) closePop();
});
function closeNav() { document.body.classList.remove('nav-open'); }
document.addEventListener('click', function (e) { var b = e.target.closest('.nav-parent'); if (b) b.parentNode.classList.toggle('open'); });
var started = false;
async function start() {
  try {
    applyRole();
    for (var k in Seeds) await Store.load(k, Seeds[k]);
    setWho();
    refreshPill();
    if (!started) {
      started = true;
      $('#burger').onclick = function () { document.body.classList.toggle('nav-open'); };
      $('#scrim').onclick = closeNav; $('#sideX').onclick = closeNav;
      $('#themeBtn').onclick = toggleTheme; paintTheme();
      window.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });
      window.addEventListener('resize', function () { if (window.innerWidth > 1024) closeNav(); });
      window.addEventListener('hashchange', route);
    }
    route();
  } catch (e) {
    $('#view').innerHTML = '<div class="card">Gagal memuat data: ' + esc(e.message) + '<br><span class="muted small">Pastikan Firestore sudah dibuat dan aturan keamanan sudah dipasang (lihat firebase/PANDUAN.md).</span></div>'; console.error(e);
  }
}
function boot() {
  if (!(window.FirebaseAdapter && window.FirebaseAuth)) { // SDK tidak termuat (offline): mode lokal
    toast('Firebase tidak termuat, memakai mode lokal (data tidak online).', false); ROLE = 'super'; return start();
  }
  if (location.protocol === 'file:') { $('#view').innerHTML = '<div class="card"><h3>Buka lewat server lokal</h3><p class="muted">Login Firebase tidak jalan jika file dibuka langsung (file://). Jalankan <code>python -m http.server 8000</code> di folder project, lalu buka <code>http://localhost:8000/admin/</code>.</p></div>'; return; }
  FirebaseAuth.onChange(function (u) {
    $('#login').hidden = !!u; $('#logout').hidden = !u;
    if (!u) { $('#view').innerHTML = ''; $('#login').hidden = false; return; }
    FirebaseAuth.role(u).then(function (r) {
      if (!r) { $('#loginErr').textContent = 'Akun ini belum didaftarkan sebagai admin. Hubungi superadmin.'; $('#login').hidden = false; $('#logout').hidden = true; FirebaseAuth.logout(); return; }
      ROLE = r; USER = u.email || ''; FirebaseAdapter.setRole(r); Store.setAdapter(FirebaseAdapter);
      return (r === 'super' ? FirebaseAdapter.migrate().catch(function (e) { console.warn('Migrasi data per sisi gagal', e); }) : Promise.resolve()).then(start);
    });
  });
  $('#loginForm').onsubmit = function (e) {
    e.preventDefault(); var f = this, b = $('button', f); b.disabled = true; $('#loginErr').textContent = '';
    FirebaseAuth.login(f.email.value.trim(), f.password.value).catch(function (err) {
      $('#loginErr').textContent = /invalid|wrong|user-not-found/.test(err.code || '') ? 'Email atau password salah.' : (err.message || 'Gagal masuk.');
    }).then(function () { b.disabled = false; f.password.value = ''; });
  };
  $('#logout').onclick = function () { FirebaseAuth.logout(); };
}
window.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
