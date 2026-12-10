# ALYZ BUILD

Dashboard Next.js untuk mengirim ZIP Flutter ke GitHub Actions dan membangun APK.

## Hanya 3 environment variables

Tambahkan di Vercel → Project → Settings → Environment Variables:

```env
GH_OWNER=username_github
GH_TOKEN=github_pat_token_kamu
GH_REPO=nama_repository
```

`GH_TOKEN` perlu akses **Contents: Read and write** serta **Actions: Read and write** pada repository yang dipakai.

## Setup

1. Buat repository GitHub bernama sesuai `GH_REPO`.
2. Masukkan seluruh isi project ini ke repository tersebut, termasuk `.github/workflows/build.yml`, lalu push ke branch `main`.
3. Deploy project Next.js ini ke Vercel.
4. Isi tiga environment variables di atas, lalu redeploy.
5. Buka website, pilih ZIP project Flutter, lalu tekan Start Build.
6. Pantau status dan log ringkasan di dashboard. APK dapat diunduh dari tab Artifacts pada halaman GitHub Actions.

Upload ZIP disimpan sementara sebagai file di repository runner. Batas upload dashboard 90 MB. Repository sebaiknya private agar source ZIP tidak terbuka untuk publik.
