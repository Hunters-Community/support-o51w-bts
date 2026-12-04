# Donasi + request topik (Saweria O51W) di Vercel

Halaman statis (`public/`) + fungsi Vercel (`api/`) + data di Firebase Realtime Database. Bot Telegram hanya **mengirim** notifikasi (tidak menerima pesan, tanpa webhook). Tanpa dependensi npm.

## Semua pengaturan ada di `config.js`
Isi: `FIREBASE_DB_URL`, `FIREBASE_SERVICE_ACCOUNT` (tempel isi JSON), `TG_TOKEN`, `TG_ADMIN_IDS`, `CRON_SECRET`, `SITE_MODE`, `SAWERIA_USER`. Environment variable Vercel dengan nama sama, jika diisi, akan menimpa `config.js`. File ini berisi rahasia: upload ke GitHub hanya jika repo PRIVAT.

## Mode tampilan (`SITE_MODE`)
- `"campur"`: pilihan Dukung saja + Request topik. Antrean menampilkan **3 donatur request terbesar**.
- `"request"`: hanya request topik.
- `"support"`: versi donasi dukungan saja (tanpa antrean).

## Firebase
1. Firebase Console → Build → Realtime Database → Create. Salin URL ke `FIREBASE_DB_URL`.
2. Project settings → Service accounts → Generate new private key → tempel isi JSON ke `FIREBASE_SERVICE_ACCOUNT`.
3. Kunci data donasi (aturan bagian lain biarkan): `{ "rules": { "requests": {".read":false,".write":false}, "meta": {".read":false,".write":false}, "rate": {".read":false,".write":false}, "tg": {".read":false,".write":false} } }`

## Deploy
Upload ke GitHub (privat) → Vercel → Add New → Project → Framework "Other" → Deploy.

## Notifikasi Telegram
Setiap donasi terbayar (dukungan atau request) dikirim ke `TG_ADMIN_IDS`, plus ringkasan antrean harian sekitar 12.00 WIB (cron `0 5 * * *`; di paket Hobby bisa meleset sampai 1 jam). Pesan terkirim saat server mendeteksi pembayaran: biasanya beberapa detik setelah bayar (halaman mengecek tiap 5 detik). Jika pembeli menutup halaman, deteksi menunggu pengunjung lain atau cron harian.

## Menandai request selesai
Tanpa bot, lakukan di Firebase Console: buka `requests/<id>` lalu ubah `status` dari `antre` menjadi `selesai`. Request itu pindah ke "Sudah dibuat" dan donatur berikutnya naik. Untuk menyembunyikan satu entri, tambahkan `hidden: true`.

## Batasan
- API Saweria komunitas (pihak ketiga, kunci bersama `cmnty-pay`, 100 permintaan/hari per IP). Server membatasi diri 90/hari. IP Vercel dipakai bersama, jadi kuota bisa habis lebih cepat.
- Format wishlist tidak ada di dokumen API; kode menebak daftar bernama wish/goal/target/gift/hadiah di profil O51W. Jika tidak muncul, sesuaikan fungsi `wishlist()` di `lib/core.js`.
- Belum diuji ke Saweria, Telegram, Firebase, dan Vercel asli (`npm test` memakai server palsu).
