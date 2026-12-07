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

  window.FirebaseAdapter = {
    get: function (k) { return db.collection(COL).doc(k).get().then(function (s) { return s.exists ? JSON.parse(s.data().json) : null; }); },
    set: function (k, v) {
      var j = JSON.stringify(v);
      if (j.length > 900000) return Promise.reject(new Error('Data terlalu besar (batas Firestore 1MB per dokumen)'));
      return db.collection(COL).doc(k).set({ json: j, updated: firebase.firestore.FieldValue.serverTimestamp() }).then(function () { return v; });
    },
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
    logout: function () { return auth.signOut(); }
  };
})();
