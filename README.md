# ALYZ BUILD — HTML edition (2 modes)

Project ini menggunakan HTML/CSS/JavaScript biasa, bukan Next.js. `build.yml` lama disalin apa adanya; `buildkey.yml` menjalankan build APK lalu bootstrap Creator Firebase.

## Deploy Vercel
1. Upload isi folder ini ke repository Web Build yang terhubung ke Vercel.
2. Root directory: `.`; Framework Preset: **Other**; Build Command: kosong; Output Directory: `public`.
3. Tambahkan Vercel Environment Variables: `BUILD_USERNAME`, `BUILD_PASSWORD`, `AUTH_SECRET` (random string panjang), `GH_OWNER=AlyzSyinee`, `GH_REPO=flutter`, `GH_TOKEN` (GitHub fine-grained PAT).
4. `GH_TOKEN` memerlukan akses repository Contents (Read and write), Actions (Read and write), dan Metadata (Read).
5. Redeploy. Buka domain Vercel, login, pilih Build Biasa atau Build + Key, lalu upload ZIP Flutter.

## GitHub repository `AlyzSyinee/flutter`
Tambahkan `.github/workflows/buildkey.yml` dari folder ini. Jangan ubah `.github/workflows/build.yml` lama. Tambahkan GitHub Actions Secrets `FIREBASE_SERVICE_ACCOUNT` (JSON service-account lengkap) dan `CREATOR_PASSWORD`. Username Creator ditetapkan `Alyz` di workflow. Mode Build Biasa hanya memanggil `build.yml`, tidak membaca kedua secret tersebut. Mode Build + Key menjalankan `buildkey.yml` dan bootstrap Creator.

## Firebase
Aktifkan Authentication > Sign-in method > Email/Password. Terapkan isi `database.rules.json` ke Realtime Database > Rules. Pastikan database URL pada workflow sesuai project Firebase kamu.

## Security
Service-account key hanya berada di GitHub Secret dan hanya digunakan oleh workflow Build + Key. Jangan commit file JSON service account ke repository atau frontend. Rotasi key jika pernah terekspos.
