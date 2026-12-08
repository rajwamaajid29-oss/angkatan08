/* ==========================================================================
   PLAYLIST MUSIK LATAR · GENERATION X8
   --------------------------------------------------------------------------
   Cara mengisi:
   1. Simpan file MP3 di folder  audio/
   2. Pastikan nama file di bawah SAMA PERSIS dengan file di folder audio/
      (huruf besar/kecil berpengaruh di GitHub Pages / Netlify).
   3. Urutan di daftar ini = urutan putar. Untuk menambah lagu, salin satu baris.

   Opsional: tambahkan  catatan: 'kenangan singkat'  di tiap lagu, tampil di bawah judul pada section "Lagu kenangan".

   Cover album:
   - Otomatis: cover asli diambil dari iTunes berdasarkan judul + artis (perlu internet).
     Tulis judul & artis semirip aslinya supaya ketemu.
   - Manual (paling akurat): tambahkan  cover: 'foto/cover/nama.jpg'  dan  album: 'Nama Album'
     di lagu tersebut. Cover manual selalu diutamakan.
   - Cadangan: foto/cover/<nama-file-mp3>.jpg, lalu logo angkatan.

   Putar otomatis:
   Browser (Chrome, Safari, dll) sering memblokir suara otomatis sebelum pengunjung menyentuh
   halaman. Kalau diblokir, musik langsung mulai di sentuhan/klik/tombol pertama di mana saja.
   Ubah  putarOtomatis: false  untuk kembali ke tombol "Putar Kenangan".

   Lagu yang filenya belum ada akan dilewati otomatis, tanpa merusak website.
   Panduan lengkap: audio/README.md
   ========================================================================== */

const MUSIK = {
  aktif: true,          // ubah ke false untuk menyembunyikan pemutar musik
  putarOtomatis: true,  // true = musik langsung diputar saat website dibuka (lihat catatan di bawah)
  volumeAwal: 0.7,      // 0 (senyap) sampai 1 (penuh), dipakai saat pertama kali
  fadeMs: 1000,          // lama suara naik pelan saat lagu mulai (0 = tanpa fade)
  coverLokal: false,     // true = coba foto/cover/<nama-file>.jpg bila cover online tidak ketemu

  lagu: [
    { judul: 'The Best of Both Worlds', artis: 'Hannah Montana', file: 'audio/best-of-both-worlds-hannah-montana.mp3' },
    { judul: 'Laut Tinggal Genangan', artis: 'The Skit', file: 'audio/laut-tinggal-genangan.mp3' },
    { judul: 'Lebih Baik', artis: 'CJR', file: 'audio/lebih-baik-cjr.mp3' },
    { judul: 'Monokrom', artis: 'Tulus', file: 'audio/monokrom-tulus.mp3' },
  ]
};