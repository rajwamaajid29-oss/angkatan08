// Placeholder foto. Untuk foto asli, taruh file sesuai foldernya lalu tulis path di file data:
// - Header/slider: 'foto/header/nama.jpg'
// - Santri ikhwan: 'foto/santri-ikhwan/nama.jpg'
// - Santri akhwat: 'foto/santri-akhwat/nama.jpg'
function img(seed, w = 800, h = 1000) { return `https://picsum.photos/seed/${seed}/${w}/${h}`; }

// Avatar inisial untuk santri yang fotonya belum tersedia
function avatar(nama) {
  const ini = String(nama || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#202838"/><stop offset="1" stop-color="#0d1118"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><circle cx="200" cy="185" r="70" fill="#2c3648"/><path d="M70 500c0-82 58-138 130-138s130 56 130 138z" fill="#2c3648"/><text x="200" y="192" font-family="Outfit, Arial, sans-serif" font-size="64" font-weight="700" fill="#d9b54a" text-anchor="middle" dominant-baseline="middle">${ini}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}


// Placeholder netral (bukan foto asli) untuk gambar yang kosong atau gagal dimuat.
// Dipakai supaya tidak pernah tampil ikon gambar rusak, tanpa mengarang foto.
function fotoPlaceholder(label) {
  const t = String(label || 'GENERATION X8').replace(/[<>&"']/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 48) || 'GENERATION X8';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#141a26"/><stop offset="1" stop-color="#080b11"/></linearGradient></defs><rect width="1200" height="900" fill="url(#g)"/><circle cx="600" cy="330" r="86" fill="none" stroke="#d9b54a" stroke-width="3" opacity=".55"/><path d="M600 262l20 48 52 5-40 34 12 51-44-27-44 27 12-51-40-34 52-5z" fill="#d9b54a" opacity=".8"/><text x="600" y="520" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" font-weight="700" letter-spacing="6" fill="#f3e3a6">GENERATION X8</text><text x="600" y="566" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" fill="#aeb8c9">${t}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// Cover netral TANPA tulisan, untuk kartu yang sudah punya judul sendiri
// (mis. kartu Organisasi) supaya teks placeholder tidak bertumpuk dengan judul.
function fotoPolos() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#141a26"/><stop offset="1" stop-color="#080b11"/></linearGradient><radialGradient id="r" cx="50%" cy="38%" r="60%"><stop offset="0" stop-color="#d9b54a" stop-opacity=".16"/><stop offset="1" stop-color="#d9b54a" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="900" fill="url(#g)"/><rect width="1200" height="900" fill="url(#r)"/><circle cx="600" cy="330" r="86" fill="none" stroke="#d9b54a" stroke-width="3" opacity=".4"/><path d="M600 262l20 48 52 5-40 34 12 51-44-27-44 27 12-51-40-34 52-5z" fill="#d9b54a" opacity=".55"/></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// Fallback aman untuk <img>: foto orang → avatar inisial, foto suasana → placeholder netral.
function avatarCadangan(el) { el.onerror = null; el.src = avatar(el.alt || 'Santri'); }
function fotoCadangan(el) { el.onerror = null; el.src = fotoPlaceholder(el.alt || el.dataset.fallback || 'GENERATION X8'); }

// Path foto lokal lama yang foldernya sudah dihapus (foto kini di Cloudinary / Firestore).
// Mengembalikan placeholder tanpa memicu request 404.
function fotoAtauCadangan(src, label) {
  return (src && !/^foto\/(header|perjalanan|Tentang Kami|cover)\//i.test(String(src)))
    ? src : fotoPlaceholder(label);
}

// Optimalisasi foto Cloudinary: kirim format & ukuran yang sesuai layar (bukan file asli 271 KB).
// URL non-Cloudinary (data URI, foto/logo, dsb.) dikembalikan apa adanya.
function cdn(src, w) {
  const s = String(src || '');
  if (!/^https?:\/\/res\.cloudinary\.com\//i.test(s) || s.indexOf('/upload/') < 0) return s;
  const opt = ['f_auto', 'q_auto', w ? 'w_' + w : '', 'c_limit'].filter(Boolean).join(',');
  return s.replace(/\/upload\/(?:([^/]+)\/)?/, function (m, t) {
    if (!t) return '/upload/' + opt + '/';
    if (!/[a-z]+_[^,/]/.test(t)) return '/upload/' + opt + '/' + t + '/'; // t = versi (v123...)
    const parts = t.split(',').filter(function (p) { return !/^w_\d+$/.test(p) && !/^c_/.test(p); });
    if (!parts.some(function (p) { return /^f_/.test(p); })) parts.unshift('f_auto');
    if (!parts.some(function (p) { return /^q_/.test(p); })) parts.push('q_auto');
    if (w) parts.push('w_' + w);
    parts.push('c_limit');
    return '/upload/' + parts.join(',') + '/';
  });
}

// Data santri, santriwati, dan galeri TIDAK disimpan di file.
// Semuanya ada di Firebase (Firestore) dan dikelola lewat dashboard admin.
// Variabel di bawah hanya wadah kosong yang diisi oleh js/live-data.js.
var SANTRI = [], SANTRIWATI = [], GALERI = [];
var KATEGORI_GALERI = ["Semua", "Ikhwan", "Akhwat"];
