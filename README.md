# GENERATION X8 · Web Angkatan 8

Website buku kenangan **Angkatan ke-8 (GENERATION X8)** Pesantren Tahfidz Ar-Rasyid, angkatan 2022 – 2025.
Dibuat dengan HTML, CSS, dan JavaScript biasa (tanpa framework, tanpa build step), jadi bisa langsung dibuka atau
di-hosting di GitHub Pages / Netlify / hosting statis lainnya.

Situs live: <https://rajwamaajid29-oss.github.io/angkatan08/>

## Halaman

| File | Isi |
|---|---|
| `index.html` | Beranda: hero slider, tentang angkatan, perjalanan 2022 – 2025, wali kelas, cuplikan santri, cuplikan galeri |
| `santri.html` | Daftar lengkap santri (putra) dan santriwati (putri) dengan pencarian, tab, dan filter kelas |
| `organisasi.html` | Struktur organisasi OSIS Ikhwan & Akhwat |
| `galeri.html` | Galeri dokumentasi dengan filter kategori dan lightbox |
| `404.html` | Halaman "tidak ditemukan" (dilayani otomatis oleh GitHub Pages) |

## Struktur Folder

```
angkatan08/
├── index.html · santri.html · organisasi.html · galeri.html · 404.html
├── robots.txt · sitemap.xml
├── css/
│   ├── style.css        # styling dasar (termasuk tampilan HP)
│   ├── redesign.css     # lapisan gaya editorial
│   ├── layout.css       # lapisan tata letak terbaru
│   ├── musik.css        # pemutar musik latar (dimuat paling akhir)
│   ├── motion.css       # animasi, hover, dan halaman Perjalanan
│   ├── galeri.css       # khusus halaman galeri
│   └── premium.css      # khusus halaman organisasi
├── js/
│   ├── common.js        # navbar, footer, modal profil santri, lightbox, aksesibilitas
│   ├── home.js          # logika beranda
│   ├── santri.js        # logika halaman santri
│   ├── galeri.js        # logika halaman galeri
│   ├── organisasi.js    # logika halaman organisasi
│   ├── live-data.js     # pemuat data publik dari Firestore (async)
│   ├── musik.js         # pemutar musik latar
│   ├── motion.js        # animasi & reveal
│   └── data/            # fallback konten lokal
│       ├── angkatan.js  # nama, tagline, cerita, perjalanan
│       ├── waliKelas.js · osis.js
│       ├── musik.js     # daftar lagu musik latar
│       └── img.js       # array data + helper foto/avatar/placeholder
├── admin/               # dashboard admin (Firebase Auth + Firestore + Cloudinary)
├── firebase/
│   ├── firestore.rules  # aturan keamanan Firestore
│   └── PANDUAN.md       # urutan deploy & catatan keamanan
├── audio/               # file MP3 musik latar (lihat audio/README.md)
└── foto/
    └── logo/            # logo, logo-mark, favicon
```

## Sumber Data

- **Data utama** (santri, galeri, slide, wali, organisasi) dimuat dari **Firestore** melalui
  `js/live-data.js`. Data diambil asinkron dengan batas waktu 8 detik.
- **Fallback lokal** ada di `js/data/` supaya halaman tetap tampil bila jaringan/DB gagal.
- Public site hanya membaca dokumen publik yang di-whitelist. Dokumen internal hanya bisa dibaca admin
  setelah login. Detail dan aturan keamanan ada di `firebase/PANDUAN.md`.

## Mengelola Konten

Konten harian sebaiknya diubah lewat **dashboard admin** (`/admin/`): tambah/ubah santri, galeri,
slide, wali, dan organisasi. Perubahan langsung tersimpan ke Firestore.

Beberapa teks statis (nama angkatan, tagline, cerita, linimasa, sosmed) masih di `js/data/angkatan.js`.

## Menjalankan Lokal

Buka `index.html` di browser, atau pakai server lokal:

```bash
# Python
python -m http.server 8000

# atau Node
npx serve .
```

Lalu buka `http://localhost:8000`.

Catatan: `python -m http.server` tidak mendukung HTTP Range, jadi geser progress bar musik tidak berfungsi
saat uji lokal. Pakai `npx serve .` atau Live Server (VS Code) jika ingin menguji pemutar musik; di hosting
sungguhan tidak ada masalah.

## Foto & Placeholder

- Foto asli disimpan di **Cloudinary** dan otomatis dioptimalkan (`f_auto`, `q_auto`, lebar sesuai layar)
  lewat helper `cdn()` di `js/data/img.js`.
- Foto yang belum diisi **tidak** memakai foto stok acak. Sistem menampilkan **avatar inisial** (untuk orang)
  atau **placeholder netral** (untuk suasana/sampul), sehingga tidak ada wajah palsu atau gambar 404.
- Jangan memakai `picsum.photos` untuk wajah santri/pengurus. Itu foto stok acak, bukan orang yang dimaksud.

## SEO & Aksesibilitas

- Setiap halaman punya `description`, Open Graph, Twitter Card, `canonical`, dan JSON-LD.
- `robots.txt` dan `sitemap.xml` tersedia; folder `admin/` dan `firebase/` tidak diindeks.
- Skip link, `aria-current`, focus trap di modal/lightbox, kontrol jeda marquee, dan pengembalian fokus
  sudah diterapkan.
- Halaman memakai `prefers-reduced-motion` untuk mematikan animasi yang tidak perlu.

## Musik Latar

Pemutar musik mengambang ada di pojok kanan bawah semua halaman.

- **Intro animasi + putar otomatis.** Saat website pertama kali dibuka, tampil intro animasi. Jika browser
  mengizinkan, web langsung terbuka dan lagu berbunyi. Jika browser memblokir suara otomatis (umum di HP),
  di akhir intro muncul "Ketuk untuk masuk". Ubah `putarOtomatis: false` di `js/data/musik.js` untuk
  mematikan intro dan putar otomatis.
- Audio memakai `preload='none'`, jadi tidak mengunduh seluruh playlist di awal. Hanya lagu yang diputar
  yang diunduh.
- Kontrol: Play/Pause, Next, Previous, progress bar, durasi, volume, dan visualizer.

> Lagu-lagu yang direncanakan adalah rekaman berhak cipta. Folder `audio/` berisi file MP3; baca bagian hak
> cipta di `audio/README.md` sebelum mempublikasikan.

## Deploy ke GitHub Pages

```bash
git add .
git commit -m "Update konten"
git push
```

Aktifkan di **Settings → Pages → Deploy from a branch → `main` / root**.

**Urutan deploy keamanan (penting):** unggah `js/live-data.js` lebih dulu, baru publikasikan
`firebase/firestore.rules`. Detail ada di `firebase/PANDUAN.md`.

### Cache browser

Setiap kali mengubah file JS/CSS, naikkan angka `?v=` pada tag `<link>` / `<script>` di file HTML
(saat ini `?v=71`). Ini memaksa browser memuat versi terbaru.

## Teknologi

- HTML5, CSS3, JavaScript (vanilla)
- Font: Hanken Grotesk, Outfit, dan Playfair Display (Google Fonts)
- Data: Firebase Firestore, foto: Cloudinary
- Admin: Firebase Auth + Firestore + Cloudinary

## Catatan Penting

- `js/app.js`, `js/struktur.js`, `js/premium.js`, dan `js/data/pengurus.js` sudah dihapus karena tidak dipakai.
- Semua konten dinamis bergantung pada JavaScript. Pengunjung tanpa JavaScript melihat pesan `<noscript>`
  dan tautan navigasi dasar.
- Halaman Organisasi hanya menampilkan bagan struktur. Nama contoh bawaan ("Nama Ketua OSIS", dll.) tidak
  ditampilkan; data asli diisi lewat dashboard admin.
