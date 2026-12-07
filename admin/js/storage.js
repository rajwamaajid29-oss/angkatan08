/* LAPISAN DATA. Semua akses data dashboard lewat objek Store (async).
   Untuk pindah ke Firebase: buat adapter baru dengan method get/set/remove/clear/upload
   lalu panggil Store.setAdapter(FirebaseAdapter). Kode tampilan tidak perlu diubah. */
(function () {
  var PREFIX = 'x8admin:';

  var LocalAdapter = {
    get: function (k) { try { return Promise.resolve(JSON.parse(localStorage.getItem(PREFIX + k))); } catch (e) { return Promise.resolve(null); } },
    set: function (k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); return Promise.resolve(v); } catch (e) { return Promise.reject(e); } },
    clear: function () { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(PREFIX) === 0) localStorage.removeItem(k); }); return Promise.resolve(); },
    /* Foto: diperkecil lalu disimpan sebagai data URL. Firebase: ganti dengan upload ke Storage, kembalikan URL. */
    upload: function (file) {
      return new Promise(function (ok, no) {
        var r = new FileReader();
        r.onerror = no;
        r.onload = function () {
          var im = new Image();
          im.onerror = no;
          im.onload = function () {
            var s = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas');
            c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            ok({ url: c.toDataURL('image/jpeg', 0.72), w: c.width, h: c.height });
          };
          im.src = r.result;
        };
        r.readAsDataURL(file);
      });
    }
  };

  var adapter = LocalAdapter, cache = {};

  window.Store = {
    setAdapter: function (a) { adapter = a; cache = {}; },
    load: function (key, seedFn) {
      if (key in cache) return Promise.resolve(cache[key]);
      return adapter.get(key).then(function (v) {
        if (v === null || v === undefined) { v = seedFn(); return adapter.set(key, v).then(function () { return v; }, function (e) { console.warn('Data awal "' + key + '" tidak disimpan (tidak ada izin tulis):', e && e.code); return v; }); }
        return v;
      }).then(function (v) { cache[key] = v; return v; });
    },
    get: function (key) { return cache[key]; },
    save: function (key, val) {
      var had = key in cache, old = cache[key];
      cache[key] = val;
      return adapter.set(key, val).catch(function (e) { if (had) cache[key] = old; else delete cache[key]; throw e; }); // gagal simpan: tampilan jangan ikut berubah
    },
    removeFile: function (url) { return adapter.remove ? Promise.resolve(adapter.remove(url)).catch(function () {}) : Promise.resolve(); },
    upload: function (f) { return adapter.upload(f); },
    uid: function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
    log: function (teks) {
      var l = (cache.aktivitas || []).slice(); l.unshift({ teks: teks, waktu: new Date().toISOString() });
      return this.save('aktivitas', l.slice(0, 40));
    },
    snapshot: function () { return JSON.parse(JSON.stringify(cache)); },
    restore: function (obj) { var self = this; return Promise.all(Object.keys(obj).map(function (k) { return self.save(k, obj[k]); })); },
    reset: function () { cache = {}; return adapter.clear(); }
  };
})();
