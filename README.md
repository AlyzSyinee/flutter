# ALYZ BUILD

Dashboard Next.js untuk upload ZIP Flutter dan build APK melalui GitHub Actions.

## Vercel Environment Variables

Atur di Vercel → Project → Settings → Environment Variables:

```env
GH_OWNER=AlyzSyinee
GH_TOKEN=github_pat_dengan_akses_repo_dan_actions
GH_REPO=flutter
BUILD_USERNAME=username_login_web
BUILD_PASSWORD=password_login_web
AUTH_SECRET=random_secret_panjang_minimal_32_karakter
```

`GH_TOKEN` memerlukan akses Contents: Read and write serta Actions: Read and write pada repository target. `BUILD_USERNAME`, `BUILD_PASSWORD`, dan `AUTH_SECRET` hanya digunakan server Vercel; jangan gunakan prefix `NEXT_PUBLIC_`.

Redeploy Vercel setelah mengubah Environment Variables.

## GitHub Repository Secrets

Di repository `AlyzSyinee/flutter` → Settings → Secrets and variables → Actions, tambahkan:

- `FIREBASE_SERVICE_ACCOUNT`: seluruh isi JSON Service Account Firebase sebagai satu secret.
- `CREATOR_PASSWORD`: password yang akan dipakai akun Creator `Alyz`.

Secret ini hanya dibaca workflow `buildkey.yml`, bukan `build.yml` dan bukan kode APK.

## Workflow

- `build.yml`: workflow build lama, tidak diubah dan tidak membaca Firebase Admin Secret.
- `buildkey.yml`: workflow baru; build APK lalu bootstrap akun Creator `Alyz` di Firebase project `alyzchat`.

Mode Build + Key akan membuat atau memperbarui akun `alyz@alyzsonic.app`, memberi custom claims `creator=true` dan `role=CREATOR`, serta menulis profil Creator ke Realtime Database. Gunakan hanya pada project Firebase yang benar.

## Deploy

1. Push seluruh isi project dashboard ini ke repository Vercel kamu.
2. Pastikan `.github/workflows/build.yml` lama di repository `AlyzSyinee/flutter` tetap ada.
3. Tambahkan `.github/workflows/buildkey.yml` baru dari folder workflow project ini ke repository `AlyzSyinee/flutter`.
4. Set GitHub Secrets seperti di atas.
5. Deploy dashboard ke Vercel dan isi Environment Variables.
6. Login ke dashboard, pilih Build Biasa atau Build + Key, upload ZIP Flutter, lalu mulai build.

Upload ZIP maksimal 90 MB. Build biasa tetap memakai workflow lama.
