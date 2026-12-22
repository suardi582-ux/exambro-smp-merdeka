# Exambro SMP - Kurikulum Merdeka

Aplikasi web **Secure Exam Browser (Exambro)** untuk jenjang SMP (Fase D - Kurikulum Merdeka) yang terdiri dari **Portal Guru** dan **Portal Siswa**, siap di-deploy ke web hosting (GitHub Pages / Netlify / Vercel) atau dibungkus menjadi aplikasi Android (`.APK`).

## Fitur Utama

### 1. Portal Siswa
- **Akses Terkunci Token:** Soal disembunyikan hingga siswa memasukkan token valid dari guru.
- **Mode Aman (Secure Mode):** Layar penuh (*fullscreen*), blokir klik kanan & pintasan developer tools, serta deteksi pindah tab/aplikasi/split-screen dengan alarm suara dan **auto-submit** jika melebihi batas pelanggaran.
- **Editor Rumus & Coretan:** Mendukung simbol Matematika, IPA/Fisika/Kimia, dan huruf Yunani yang bisa langsung disalin ke Google Form.
- **Simulasi Soal Bawaan:** Tetap berfungsi meski guru belum menautkan URL Google Form.

### 2. Portal Guru
- **Manajemen 12 Mapel Kurikulum Merdeka:** Atur judul ujian, tautan Google Form, token, durasi, batas pelanggaran, dan status aktif/nonaktif.
- **Log Pelanggaran & Pengumpulan:** Memantau riwayat penyelesaian dan pelanggaran siswa.
- **Ekspor Paket Siswa:** Unduh satu file `.html` mandiri (`Exambro-Siswa-SMP-Merdeka.html`) atau salin tautan konfigurasi (`#cfg=...`).

## Struktur Folder & Akses Terpisah
- `index.html` (`/` — **Khusus Portal Siswa**): Halaman ujian terkunci token, tanpa tombol atau skrip Portal Guru.
- `guru.html` (`/guru` — **Khusus Portal Guru**): Server manajemen soal, token, log pelanggaran, ganti PIN, dan ekspor link/file siswa.
- `css/style.css` — Gaya kustom
- `js/config.js` — Konfigurasi 12 mapel, simbol, dan manajemen penyimpanan
- `js/student.js` — Logika ruang ujian siswa & anti-kecurangan
- `js/teacher.js` — Logika dashboard guru & ekspor paket siswa
- `js/app.js` — Inisialisasi aplikasi & Service Worker
- `manifest.json` & `sw.js` — Dukungan PWA (*Add to Home Screen* khusus Portal Siswa)
- `capacitor.config.json` — Konfigurasi dasar untuk build APK via Capacitor
- `vercel.json` — Konfigurasi hosting & header PWA di Vercel

## Deploy ke GitHub Pages
1. Unggah seluruh file ke repositori GitHub.
2. Buka **Settings → Pages** pada repositori.
3. Pilih branch `main` dan folder `/ (root)`, lalu klik **Save**.
