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


// Data santri, santriwati, galeri, dan prestasi TIDAK disimpan di file.
// Semuanya ada di Firebase (Firestore) dan dikelola lewat dashboard admin.
// Variabel di bawah hanya wadah kosong yang diisi oleh js/live-data.js.
var SANTRI = [], SANTRIWATI = [], PRESTASI = [], GALERI = [];
var KATEGORI_GALERI = ["Semua", "Ikhwan", "Akhwat"];
