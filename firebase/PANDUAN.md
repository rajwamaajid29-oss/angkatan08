
# Panduan Setup Website Angkatan 08

Proyek: `angkatan-08`

## 1. Setup Firebase

Buka https://console.firebase.google.com

### A. Authentication

1. Pilih proyek `angkatan-08`.
2. Buka Authentication.
3. Klik Get Started.
4. Masuk ke Sign-in method.
5. Aktifkan Email/Password.
6. Tambahkan akun Superadmin melalui tab Users.
7. Pastikan email Superadmin sudah diverifikasi.
8. Buka Settings > Authorized domains.
9. Tambahkan domain hosting website.

Email Superadmin utama:
`[EMAIL_SUPERADMIN]`

### B. Firestore Database

1. Buka Firestore Database.
2. Klik Create database.
3. Pilih Production mode.
4. Pilih lokasi database, misalnya `asia-southeast2`.
5. Buka tab Rules.
6. Salin isi `firebase/firestore.rules`.
7. Klik Publish.

### C. Firebase Storage

1. Buka Storage.
2. Klik Get Started jika menggunakan Firebase Storage.
3. Buka tab Rules.
4. Salin isi `firebase/storage.rules`.
5. Klik Publish.

Catatan:
Firebase Storage dapat memerlukan paket Blaze.
Periksa ketentuan dan biaya sebelum mengaktifkannya.

---

## 2. Menjalankan Website

Jangan membuka website dengan klik dua kali file HTML.

Jalankan server lokal dari folder project:

```bash
python -m http.server 8000
```

Kemudian buka:

http://localhost:8000/admin/

Login menggunakan akun Firebase yang sudah terdaftar.

---

## 3. Sistem Dashboard

Dashboard digunakan untuk mengelola:

- Beranda
- Data Santri
- Organisasi
- Galeri
- Pengaturan
- Kelola Admin

Perubahan data disimpan melalui Firebase.

Website publik membaca data terbaru melalui:

`js/live-data.js`

Jika Firestore gagal dimuat, website dapat menggunakan data bawaan dari:

`js/data/*.js`

---

## 4. Upload Foto

Website mendukung dua pilihan penyimpanan foto.

### Pilihan A: Firebase Storage

Foto diunggah ke folder:

`uploads/`

Ketentuan:

- Hanya Superadmin yang dapat mengunggah foto.
- Maksimal ukuran file 5 MB.
- Hanya file gambar.
- Pengunjung dapat melihat foto.

### Pilihan B: Cloudinary

Cloudinary dapat digunakan sebagai alternatif penyimpanan foto.

Langkah setup:

1. Buka https://cloudinary.com
2. Buat akun.
3. Buka Settings > API Keys.
4. Catat Cloud Name.
5. Buka Settings > Upload.
6. Pilih Upload Presets.
7. Klik Add Upload Preset.
8. Isi nama preset: `x8-unsigned`.
9. Atur Signing Mode menjadi Unsigned.
10. Simpan konfigurasi.

Isi file:

`admin/js/cloudinary-config.js`

Gunakan konfigurasi berikut:

```javascript
const CLOUDINARY_CONFIG = {
  cloudName: 'ISI_CLOUD_NAME',
  uploadPreset: 'x8-unsigned'
};
```

Jangan pernah memasukkan API Secret ke JavaScript frontend.

Catatan:
Foto yang sudah diunggah ke Cloudinary tidak otomatis terhapus ketika data dihapus dari website.
Penghapusan foto dilakukan melalui Media Library Cloudinary.

---

## 5. Data Santri dan Galeri

Data santri dan galeri disimpan di Firestore.

File data lama berikut sudah tidak digunakan:

- `js/data/santri.js`
- `js/data/santriwati.js`
- `js/data/galeri.js`

Folder foto lama:

- `foto/santri-*`
- `foto/galeri`

Data santri dan galeri sekarang dikelola melalui dashboard.

PENTING:

- Jangan klik Reset di dashboard.
- Reset dapat mengembalikan data ke data bawaan yang sekarang kosong.
- Lakukan Ekspor backup JSON secara berkala.
- Simpan backup di lokasi yang aman.

---

## 6. Pengelolaan Beranda

Seluruh konten beranda dikelola melalui menu Kelola Beranda.

Bagian yang dapat diubah:

### Hero
- Identitas angkatan.
- Teks utama.
- Konten pembuka.

### Tentang Angkatan
- Judul.
- Deskripsi.
- Dua foto pendukung.

### Foto Header
- Tambah foto.
- Ganti foto.
- Hapus foto.
- Atur urutan menggunakan tombol naik dan turun.

### Perjalanan Tiga Tahun
- Tambah tahun.
- Ubah judul.
- Ubah cerita.
- Mengatur fokus.
- Mengunggah dua foto.

### Wali Kelas
Mengelola informasi wali kelas pendamping.

Logo dan navbar tidak dikelola melalui dashboard.

Untuk mengganti logo:

`foto/logo/logo.png`

Untuk mengubah menu navbar:

`js/common.js`

---

## 7. Sistem Hak Akses Admin

Website menggunakan tiga peran administrator.

| Peran | Hak Akses |
|---|---|
| Superadmin | Semua menu |
| Admin Putra (ikhwan) | Santri Putra, Organisasi Ikhwan, Galeri Putra dan Umum |
| Admin Putri (akhwat) | Santri Putri, Organisasi Akhwat, Galeri Putri dan Umum |

### Superadmin

Dapat mengelola:

- Beranda
- Santri
- Organisasi
- Galeri
- Pengaturan
- Kelola Admin

### Admin Putra

Dapat mengelola:

- Santri Putra
- Organisasi Ikhwan
- Galeri Ikhwan
- Galeri Umum

### Admin Putri

Dapat mengelola:

- Santri Putri
- Organisasi Akhwat
- Galeri Akhwat
- Galeri Umum

Pembatasan hak akses diterapkan melalui Firebase Firestore Rules, bukan hanya tampilan dashboard.

Foto kategori Umum dapat ditampilkan pada galeri Ikhwan dan Akhwat.

---

## 8. Setup Awal Setelah Update

Lakukan langkah berikut secara berurutan.

### Langkah 1: Update Website

Upload versi terbaru:

`js/live-data.js`

Pastikan dashboard dan website publik menggunakan versi terbaru.

### Langkah 2: Publish Firestore Rules

Buka Firebase Console > Firestore Database > Rules.

Tempel isi:

`firebase/firestore.rules`

Kemudian klik Publish.

### Langkah 3: Login Superadmin

Login menggunakan akun Superadmin.

Superadmin utama ditentukan melalui konfigurasi aplikasi dan Firestore Rules.

Pada login awal setelah pembaruan, sistem akan melakukan pemisahan data menjadi dokumen:

- `santri_ikhwan`
- `santri_akhwat`
- `organisasi_ikhwan`
- `organisasi_akhwat`
- `galeri_ikhwan`
- `galeri_akhwat`
- `galeri_umum`

Dokumen lama tetap disimpan sebagai cadangan.

Jangan hapus dokumen lama sebelum memastikan data baru sudah lengkap.

### Langkah 4: Aktifkan Pembuatan Akun

Buka:

Firebase Console > Authentication > Settings > User actions.

Aktifkan Enable create (sign-up) jika dashboard menggunakan fitur Tambah Admin melalui browser.

Akun yang belum terdaftar di koleksi `admins` tidak mendapatkan hak akses pengelolaan data.

### Langkah 5: Tambah Admin

Buka dashboard:

Kelola Admin > Tambah Admin.

Masukkan:

- Email admin.
- Password minimal 8 karakter.
- Peran admin.

Jika email sudah memiliki akun Firebase, gunakan akun tersebut sesuai alur aplikasi.

### Langkah 6: Cabut Akses Admin

Untuk mencabut hak akses:

Kelola Admin > Hapus.

Akun Firebase tetap ada, tetapi tidak lagi memiliki hak pengelolaan data melalui Firestore Rules.

---

## 9. Ketentuan Dokumen Publik

Dokumen yang dapat dibaca pengunjung:

- angkatan
- slide
- perjalanan
- wali
- santri
- santri_ikhwan
- santri_akhwat
- organisasi
- organisasi_ikhwan
- organisasi_akhwat
- galeri
- galeri_ikhwan
- galeri_akhwat
- galeri_umum
- kategoriGaleri

Jika menambahkan jenis dokumen publik baru, perbarui dua bagian:

1. Array PUBLIK di `js/live-data.js`.
2. Fungsi publik() di `firebase/firestore.rules`.

Dokumen berikut hanya dapat dibaca admin yang memiliki akses:

- aktivitas
- komentar
- pengaturan
- tampilan
- menu

Semua admin dapat menambahkan log Aktivitas Terbaru sesuai aturan aplikasi.

---

## 10. Privasi Data Santri

Website menampilkan informasi santri seperti:

- Nama.
- Kota.
- Sekolah lanjutan.
- Cita-cita.
- Foto.

Informasi tersebut merupakan data pribadi anak.

Pastikan memperoleh izin dari santri, orang tua, atau pihak sekolah sebelum mempublikasikan informasi dan foto.

Pertimbangkan untuk mengurangi informasi lokasi yang terlalu spesifik apabila tidak diperlukan.

---

## 11. Backup dan Pemeliharaan

Lakukan backup secara berkala.

Langkah backup:

1. Login ke dashboard.
2. Buka menu Ekspor.
3. Unduh backup JSON.
4. Simpan di lokasi yang aman.

Jangan mengandalkan GitHub sebagai satu-satunya tempat penyimpanan backup database.

Pastikan Firebase Rules selalu diperbarui dan diuji setelah perubahan sistem.

---

## 12. Catatan Keamanan

- Jangan mengunggah password ke GitHub.
- Jangan mengunggah Firebase Service Account JSON.
- Jangan mengunggah Cloudinary API Secret.
- Jangan membagikan kredensial Superadmin.
- Gunakan Firebase Authentication.
- Pastikan email Superadmin terverifikasi.
- Uji hak akses setiap peran admin.
- Periksa data yang ditampilkan secara publik.
