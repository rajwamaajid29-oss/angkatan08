/* Konfigurasi proyek Firebase "angkatan-08". Kunci web ini memang publik; yang menjaga data adalah aturan keamanan (lihat folder firebase/). */
var FIREBASE_CONFIG = {
  apiKey: "AIzaSyDFsr5-u1S1s4ty0NjWcP0JPY7HHDMojzA",
  authDomain: "angkatan-08.firebaseapp.com",
  projectId: "angkatan-08",
  storageBucket: "angkatan-08.firebasestorage.app",
  messagingSenderId: "440401833684",
  appId: "1:440401833684:web:b20671b4620ba8633c1541",
  measurementId: "G-KHHMHC9Q3Z"
};

/* Superadmin utama. Selalu punya akses penuh (juga dipakai sebagai "kunci awal" sebelum ada daftar admin).
   Superadmin hanya satu. Admin lain (putra / putri) didaftarkan dari menu "Kelola Admin" di dashboard. Samakan dengan firebase/firestore.rules. */
var SUPER_EMAILS = ['superadmin@angkatan08.com'];
