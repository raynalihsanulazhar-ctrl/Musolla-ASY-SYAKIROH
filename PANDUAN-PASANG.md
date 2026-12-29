# Panduan pasang (kerjakan berurutan)

## A. Database (Supabase)
1. Buka supabase.com, daftar, klik **New project**. Catat password database.
2. Buka menu **SQL Editor**, klik **New query**.
3. Buka file `supabase/migrations/001_init.sql`, salin semua isinya, tempel, klik **Run**.
4. Ulangi untuk `002_events.sql`.
5. Ulangi untuk `003_lengkap.sql`.
6. Ulangi untuk `004_izin_dan_bukti.sql`.
   Jika database ini sudah pernah dipakai, jalankan file yang belum saja (biasanya hanya 004).
7. Buka **Authentication**, cari pengaturan pendaftaran, matikan **Allow new users to sign up**.
8. Buka **Authentication > Users**, klik **Add user > Create new user**. Isi email dan password, centang **Auto Confirm User**.
9. Kembali ke **SQL Editor**, jalankan ini (ganti emailnya):
   `update profiles set role='super_admin' where email='email@anda.com';`
10. Buka **Project Settings > API Keys**. Salin kunci **anon** atau **publishable**. Salin juga **Project URL**. Jangan pakai kunci **secret / service_role**.

## B. Simpan kode (GitHub)
1. Ekstrak file zip di komputer.
2. Buka github.com, klik **New repository**, pilih **Private**, klik **Create**.
3. Klik **uploading an existing file**, seret semua isi folder, klik **Commit changes**.
4. Pastikan folder `.github` ikut terunggah. Kalau tidak: **Add file > Create new file**, ketik nama `.github/workflows/apk.yml`, tempel isinya, simpan.
5. Buka **Settings > Secrets and variables > Actions > New repository secret**.
6. Buat `VITE_SUPABASE_URL`, isi Project URL.
7. Buat `VITE_SUPABASE_ANON_KEY`, isi kunci anon.

## C. Buat APK Android
1. Buka tab **Actions**, pilih **Build APK**, klik **Run workflow**.
2. Tunggu sampai centang hijau.
3. Klik hasilnya, unduh **asy-syakiroh-apk** di bagian **Artifacts**.
4. Ekstrak, kirim `app-debug.apk` ke HP, pasang. Ini versi uji coba.
   Di dalam APK, tombol unduh CSV dan Cetak mungkin tidak berfungsi. Pakai versi web untuk itu.

## D. Pasang versi web (Vercel)
1. Buka vercel.com, masuk dengan GitHub.
2. Klik **Add New > Project**, pilih repo tadi.
3. Di **Environment Variables**, isi dua nama dan nilai yang sama seperti bagian B.
4. Klik **Deploy**.

## E. Isi data awal
1. Buka web, menu **Pengurus**, masuk.
2. Tab **Pengaturan**: isi rekening, gambar QRIS, dan koordinat.
3. Cocokkan jadwal salat dengan jadwal Kemenag.

Kalau ada tulisan merah atau gagal, kirim tangkapan layarnya.
