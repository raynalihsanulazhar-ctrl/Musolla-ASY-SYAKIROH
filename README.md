# Asy-Syakiroh Digital (tahap 1)

## 1. Supabase
1. Buat project di supabase.com.
2. SQL Editor: jalankan `supabase/migrations/001_init.sql`.
3. Authentication: matikan pendaftaran publik (Allow new users to sign up).
4. Salin `.env.example` menjadi `.env`, isi dari Project Settings > API.

## 2. Jalankan
    npm install
    npm run dev
Super Admin (sekali saja):

    ADMIN_EMAIL=anda@email.com ADMIN_PASSWORD='password-panjang' node --env-file=.env scripts/create-superadmin.mjs

Pengurus lain: tambahkan di Authentication > Users, lalu di SQL Editor:
`update profiles set role='bendahara' where id='UUID';`
Rekening: `update mosque_settings set bank_account='BANK - NOMOR - a.n. NAMA';`

## 3. GitHub dan APK
1. Buat repo kosong (disarankan private), lalu unggah semua isi folder ini, termasuk `.github`.
2. Settings > Secrets and variables > Actions: isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
3. Tab Actions > Build APK > Run workflow. Unduh APK dari bagian Artifacts.

APK ini versi debug untuk uji coba. Play Store memerlukan build rilis bertanda tangan.
Web: deploy ke Vercel/Cloudflare Pages (build `npm run build`, folder `dist`).

## Catatan
Cocokkan koordinat dan jadwal salat dengan jadwal Kemenag sebelum dipakai.

## Belum dibuat
Al-Qur'an, doa, dzikir, kiblat, kalender, kegiatan, TPA, inventaris, QRIS, halaman pengaturan dan pengguna,
notifikasi, grafik, PDF/Excel, backup, iqamah, bukti transaksi kas.
