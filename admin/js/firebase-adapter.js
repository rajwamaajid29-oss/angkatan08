/* ADAPTER FIREBASE: Firestore (data), Storage (foto), Auth (login admin).
   Data disimpan di koleksi "x8", satu dokumen per kunci (santri, galeri, dst.) berisi field json. */
(function () {
  if (!window.firebase || !window.FIREBASE_CONFIG) return; // SDK gagal dimuat: dashboard jatuh ke mode lokal
  firebase.initializeApp(FIREBASE_CONFIG);
  var db = firebase.firestore(), auth = firebase.auth(), storage = firebase.storage(), COL = 'x8';

  function compress(file) {
    return new Promise(function (ok, no) {
      var r = new FileReader(); r.onerror = no;
      r.onload = function () {
        var im = new Image(); im.onerror = no;
        im.onload = function () {
          var png = file.type === 'image/png', s = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          c.toBlob(function (b) { b ? ok({ blob: b, w: c.width, h: c.height }) : no(new Error('Gagal memproses foto')); }, png ? 'image/png' : 'image/jpeg', 0.8);
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  /* Santri & organisasi dipecah per sisi (santri_ikhwan, santri_akhwat, ...) supaya aturan keamanan Firestore
     bisa membedakan admin putra / putri. Bagi kode dashboard tetap tampak sebagai SATU daftar. */
  var SHARD = {
    santri: { f: 'sisi', sides: ['ikhwan', 'akhwat'], d: 'ikhwan' },
    organisasi: { f: 'sayap', sides: ['ikhwan', 'akhwat'], d: 'ikhwan' },
    galeri: { f: 'kategori', sides: ['ikhwan', 'akhwat', 'umum'], d: 'umum' }      // 'umum' tampil di galeri putra & putri, boleh ditulis semua admin
  }, role = 'super', last = {};
  function sideOf(k, r) { var v = String(r && r[SHARD[k].f] || '').toLowerCase(); return SHARD[k].sides.indexOf(v) > -1 ? v : SHARD[k].d; }
  function readDoc(name) { return db.collection(COL).doc(name).get().then(function (s) { return s.exists ? JSON.parse(s.data().json) : null; }); }
  function writeDoc(name, j) {
    if (j.length > 900000) return Promise.reject(new Error('Data terlalu besar (batas Firestore 1MB per dokumen)'));
    return db.collection(COL).doc(name).set({ json: j, updated: firebase.firestore.FieldValue.serverTimestamp() }).then(function () { last[name] = j; });
  }
  function canWrite(side) { return role === 'super' || role === side || side === 'umum'; }   // 'umum' (galeri) boleh ditulis admin putra & putri
  function loadShard(k) {
    var sides = SHARD[k].sides;
    return Promise.all([readDoc(k)].concat(sides.map(function (s) { return readDoc(k + '_' + s); }))).then(function (r) {
      var legacy = r[0], part = {}, ada = false;
      sides.forEach(function (s, i) { part[s] = r[i + 1]; if (r[i + 1] !== null) ada = true; });
      if (!legacy && !ada) return null;
      return { legacy: legacy, part: part };
    });
  }

  window.FirebaseAdapter = {
    setRole: function (r) { role = r; last = {}; },
    get: function (k) {
      if (!(k in SHARD)) return readDoc(k);
      return loadShard(k).then(function (d) {
        if (!d) return null;
        var out = [];
        SHARD[k].sides.forEach(function (s) {
          var a = d.part[s];
          last[k + '_' + s] = a === null ? null : JSON.stringify(a);                  // null = belum ada, akan ditulis oleh superadmin
          if (a === null) a = (d.legacy || []).filter(function (x) { return sideOf(k, x) === s; }); // dokumen lama (sebelum dipecah)
          out = out.concat(a);
        });
        return out;
      });
    },
    set: function (k, v) {
      if (!(k in SHARD)) {
        var j = JSON.stringify(v);
        if (j.length > 900000) return Promise.reject(new Error('Data terlalu besar (batas Firestore 1MB per dokumen)'));
        return db.collection(COL).doc(k).set({ json: j, updated: firebase.firestore.FieldValue.serverTimestamp() }).then(function () { return v; });
      }
      var jobs = [];
      SHARD[k].sides.forEach(function (s) {
        if (!canWrite(s)) return;                                                      // sisi lain bukan wewenang admin ini
        var name = k + '_' + s, j = JSON.stringify(v.filter(function (x) { return sideOf(k, x) === s; }));
        if (j !== last[name]) jobs.push(writeDoc(name, j));
      });
      return Promise.all(jobs).then(function () { return v; });
    },
    /* Superadmin: pecah dokumen lama (santri, organisasi) menjadi dokumen per sisi bila belum ada. Dokumen lama dibiarkan sebagai cadangan. */
    migrate: function () {
      return Promise.all(Object.keys(SHARD).map(function (k) {
        return loadShard(k).then(function (d) {
          if (!d || !d.legacy) return;
          return Promise.all(SHARD[k].sides.map(function (s) {
            if (d.part[s] !== null) return;
            return writeDoc(k + '_' + s, JSON.stringify(d.legacy.filter(function (x) { return sideOf(k, x) === s; })));
          }));
        });
      }));
    },
    /* Buat akun login baru dari dashboard. Memakai instance Firebase kedua agar sesi superadmin tidak berganti. */
    createAccount: function (email, password) {
      var app = firebase.apps.filter(function (x) { return x.name === 'akun-baru'; })[0] || firebase.initializeApp(FIREBASE_CONFIG, 'akun-baru');
      var a2 = app.auth();
      return a2.createUserWithEmailAndPassword(String(email).trim().toLowerCase(), password).then(function () { return a2.signOut(); });
    },
    /* Daftar admin (koleksi "admins", ID = email huruf kecil) */
    listAdmins: function () { return db.collection('admins').get().then(function (q) { return q.docs.map(function (d) { return { email: d.id, role: d.data().role }; }); }); },
    setAdmin: function (email, r) { return db.collection('admins').doc(String(email).trim().toLowerCase()).set({ role: r, updated: firebase.firestore.FieldValue.serverTimestamp() }); },
    removeAdmin: function (email) { return db.collection('admins').doc(String(email).trim().toLowerCase()).delete(); },
    clear: function () { return db.collection(COL).get().then(function (q) { return Promise.all(q.docs.map(function (d) { return d.ref.delete(); })); }); },
    remove: function (url) { return storage.refFromURL(url).delete(); },
    upload: function (file) {
      return compress(file).then(function (c) {
        var CL = window.CLOUDINARY;
        if (CL && CL.cloudName && CL.uploadPreset) { // gratis: Cloudinary (unsigned upload)
          var fd = new FormData();
          fd.append('file', c.blob, c.blob.type === 'image/png' ? 'foto.png' : 'foto.jpg'); fd.append('upload_preset', CL.uploadPreset); fd.append('folder', 'x8');
          return fetch('https://api.cloudinary.com/v1_1/' + CL.cloudName + '/image/upload', { method: 'POST', body: fd })
            .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.secure_url) throw new Error('Cloudinary: ' + ((j.error && j.error.message) || r.status)); return { url: j.secure_url, w: c.w, h: c.h }; }); });
        }
        throw new Error('Cloudinary belum diisi. Buka admin/js/cloudinary-config.js lalu isi cloudName dan uploadPreset.'); // Firebase Storage butuh paket Blaze, jadi tidak dipakai
      });
    }
  };
  window.FirebaseAuth = {
    onChange: function (cb) { auth.onAuthStateChanged(cb); },
    login: function (e, p) { return auth.signInWithEmailAndPassword(e, p); },
    logout: function () { return auth.signOut(); },
    /* Peran akun: 'super' | 'ikhwan' | 'akhwat' | null (belum didaftarkan sebagai admin) */
    role: function (u) {
      var em = String(u.email || '').toLowerCase();
      if ((window.SUPER_EMAILS || []).map(function (x) { return x.toLowerCase(); }).indexOf(em) > -1) return Promise.resolve('super');
      return db.collection('admins').doc(em).get().then(function (s) { var r = s.exists && s.data().role; return ['ikhwan', 'akhwat'].indexOf(r) > -1 ? r : null; }).catch(function () { return null; });
    }
  };
})();
