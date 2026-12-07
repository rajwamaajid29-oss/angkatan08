# Setup Firebase (sekali saja)

Proyek: `angkatan-08`. Lakukan langkah ini di https://console.firebase.google.com

1. **Authentication** → Get started → Sign-in method → aktifkan **Email/Password**.
   Tab **Users** → **Add user** → isi email & password admin.
   Tab **Settings → User actions** → matikan **Enable create (sign-up)** supaya orang lain tidak bisa mendaftar.
   Tab **Settings → Authorized domains** → tambahkan domain hosting website (mis. `namamu.github.io`). `localhost` sudah ada.
2. **Firestore Database** → Create database (mode production, lokasi bebas, mis. `asia-southeast2`).
   Tab **Rules** → tempel isi `firebase/firestore.rules` → ganti `GANTI_DENGAN_EMAIL_ADMIN@gmail.com` dengan email admin tadi → Publish.
3. **Storage** → Get started (butuh paket Blaze di beberapa akun; ada kuota gratis).
   Tab **Rules** → tempel isi `firebase/storage.rules` → ganti emailnya → Publish.

# Memakai dashboard
- Buka lewat server, **bukan klik dua kali**: `python -m http.server 8000` di folder project, lalu `http://localhost:8000/admin/`.
  (Login Firebase tidak jalan di `file://`.)
- Login pertama otomatis mengisi Firestore dengan data dari `js/data/*.js`.
- Setelah itu semua perubahan tersimpan online, dan website publik (`js/live-data.js`) membaca data itu setiap halaman dibuka.
- Foto yang diunggah di dashboard masuk ke Firebase Storage (folder `uploads/`).

# Catatan
- Jika Firestore gagal dimuat, website publik otomatis memakai data bawaan `js/data/*.js`.
- Bagan OSIS di website hanya diganti jika tiap sayap punya 1 Pembina dan minimal 4 pengurus Inti (urutan: Ketua, Wakil, Sekretaris, Bendahara). Jangan hapus yang Inti.
- Komentar & pengaturan hanya dipakai dashboard, belum tampil di website.

# Upload foto gratis (Cloudinary), tanpa Firebase Storage
Firebase Storage butuh paket Blaze. Sebagai gantinya foto diunggah ke Cloudinary (gratis):
1. Daftar di cloudinary.com, catat **Cloud name** (Settings > API Keys).
2. Settings > Upload > Upload presets > Add upload preset. Nama `x8-unsigned`, **Signing mode: Unsigned**, Save.
3. Isi `admin/js/cloudinary-config.js` (cloudName dan uploadPreset).
4. Buka dashboard lewat `http://127.0.0.1:5500/admin/` (pakai `/` di akhir).
Foto lama di Cloudinary tidak ikut terhapus saat data dihapus (browser tidak boleh menghapus tanpa API secret); hapus manual di Media Library bila perlu.

# Data santri, galeri, prestasi tidak lagi ada di file
File `js/data/santri.js`, `santriwati.js`, `galeri.js`, `prestasi.js` dan folder `foto/santri-*`, `foto/galeri` sudah dihapus. Semua datanya hanya ada di Firestore, foto di Cloudinary. Wadah kosongnya (`SANTRI`, `GALERI`, dst.) ada di akhir `js/data/img.js`.
- Jangan klik **Reset** di dashboard: reset mengembalikan ke data bawaan yang sekarang kosong.
- Simpan hasil **Ekspor** (backup JSON) dari dashboard secara berkala sebagai cadangan.

# Semua isi beranda diatur di "Kelola Beranda"
Satu halaman, dari atas ke bawah:
- Hero, identitas, teks Tentang Angkatan + 2 foto Tentang.
- **Foto header**: slider paling atas. Tambah/ganti/hapus, geser urutan dengan ↑ ↓.
- **Perjalanan tiga tahun**: tambah/ubah/hapus tahun (judul, cerita, fokus, 2 foto). Di website urut tahun.
- Wali kelas pendamping.
Data baru (`slide`, `perjalanan`) otomatis dibuat di Firestore saat dashboard dibuka pertama kali setelah update.
Logo dan menu navbar TIDAK diatur dari admin, tapi lewat kode: ganti file `foto/logo/logo.png` (PNG transparan), dan ubah daftar `MENU` di `js/common.js`.
