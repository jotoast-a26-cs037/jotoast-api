# jotoast-api

Backend Express (Joi, prefix `/api/v1`) untuk aplikasi JoReel (Jotoast AI Studio), Tim A26-CS037. API menangani login pemilik, unggahan video, pembuatan konten, dan koordinasi ke `jotoast-ai-service` (Gemini) serta `jotoast-render-worker` (FFmpeg).

Gambaran seluruh sistem, cara menjalankan semua layanan, dan panduan asesor ada di repo `jotoast-docs`.

| | |
|---|---|
| API online | https://jotoast-api-production.up.railway.app |
| Swagger online | https://jotoast-api-production.up.railway.app/api/docs |
| Kontrak API | `openapi.yaml` (v1.1.0), disalin dari `jotoast-docs/api/openapi.yaml` |

Kalau endpoint berubah, perbarui `openapi.yaml` di kedua repo.

## Dokumentasi API (Swagger)

Setelah server jalan, buka http://localhost:3000/api/docs. Halaman dibaca dari `openapi.yaml` di akar repo. Nodemon tidak memantau file `.yaml`, jadi ketik `rs` di terminal `npm run dev` setelah mengubahnya.

Grup endpoint: Sistem, Auth, Upload, Konten, Pengaturan (13 path).

## Prasyarat

- Node.js 18 ke atas (diuji dengan v22)
- `jotoast-ai-service` dan `jotoast-render-worker` berjalan bila ingin membuat video (login dan Swagger tetap bisa tanpa keduanya)
- Opsional: database Postgres (Neon) dan bucket Supabase

## Menjalankan

```bash
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
# isi nilai di .env, lihat tabel di bawah
npm run dev
```

Cek: http://localhost:3000/api/v1/health

Server **menolak jalan** bila:

- `JWT_SECRET` kurang dari 32 karakter atau masih nilai bawaan,
- `OWNER_USERS` kosong atau masih memakai kata sandi bawaan,
- `AUTH_DISABLED=true` bersama `NODE_ENV=production`.

Contoh `.env` minimal untuk lokal:

```
PORT=3000
JWT_SECRET=ganti-dengan-string-acak-minimal-32-karakter
OWNER_USERS=pemilik:kata-sandi-anda
CORS_ORIGIN=http://localhost:5173
AI_SERVICE_URL=http://localhost:8000
RENDER_SERVICE_URL=http://127.0.0.1:3001
```

Login uji:

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"identifier":"pemilik","password":"kata-sandi-anda"}'
```

Untuk uji frontend tanpa login, set `AUTH_DISABLED=true` (hanya lokal).

## Variabel lingkungan

Salin `.env.example` menjadi `.env`, lalu isi. Jangan commit `.env`.

| Variabel | Fungsi | Nilai bawaan |
|---|---|---|
| `PORT` | Port server API | `3000` |
| `JWT_SECRET` | Kunci penandatangan token, minimal 32 karakter dan bukan nilai bawaan | `dev-secret-ganti-di-env` (ditolak pengaman) |
| `CORS_ORIGIN` | Alamat frontend yang diizinkan, tanpa garis miring di akhir | `http://localhost:5173` |
| `OWNER_USERS` | Akun pemilik, format `user1:pass1,user2:pass2` | `pemilik1:password123` (ditolak pengaman) |
| `MAX_UPLOAD_MB` | Batas ukuran satu berkas unggahan (MB) | `100` |
| `AUTH_DISABLED` | `true` hanya untuk uji lokal. Ditolak saat `NODE_ENV=production` | `false` |
| `AI_SERVICE_URL` | Alamat `jotoast-ai-service` | `http://localhost:8000` |
| `AI_TIMEOUT_MS` | Batas waktu menunggu layanan AI (ms) | `180000` |
| `RENDER_SERVICE_URL` | Alamat `jotoast-render-worker` | `http://127.0.0.1:3001` |
| `UPLOAD_DIR` | Folder unggahan mode lokal | `../jotoast-ai-service/samples` |
| `DATABASE_URL` | Alamat koneksi Postgres | tanpa bawaan |
| `SUPABASE_URL` | Alamat proyek Supabase untuk storage | tanpa bawaan |
| `SUPABASE_SERVICE_KEY` | Kunci service Supabase (rahasia) | tanpa bawaan |
| `SUPABASE_BUCKET` | Nama bucket video | `jotoast-videos` |
| `NODE_ENV` | Isi `production` saat deploy | tidak diatur |

## Alur singkat

1. `POST /uploads/presign` memberi URL unggah. Di mode lokal, file dikirim lewat `PUT /uploads/local/{fileKey}?token=...` (publik, wajib token dari presign).
2. `POST /contents` membuat konten, memanggil `jotoast-ai-service` (Gemini), lalu `jotoast-render-worker` (FFmpeg).
3. Status konten dipantau lewat `GET /contents/{id}`. Hasil diunduh lewat `GET /contents/{id}/download`.

Kode error yang dipakai antara lain 429 `TOO_MANY_REQUESTS` (login), 502 `STORAGE_ERROR`, 400 `FILE_TOO_LARGE` dan `UNSUPPORTED_FORMAT` (unggah), serta 404 pada `/contents/{id}`.

## Penyimpanan data

| Data | Jika terisi | Jika kosong |
|---|---|---|
| `DATABASE_URL` | Konten disimpan di Postgres (Neon) dan tetap ada setelah restart | Data hanya di memori dan hilang saat server berhenti |
| `SUPABASE_URL` dan `SUPABASE_SERVICE_KEY` | Video disimpan di Supabase Storage (juga ke folder lokal) | Video hanya di folder `UPLOAD_DIR` |

Proses yang terputus saat server mati ditandai `gagal` agar bisa dicoba ulang.

Untuk deploy dengan layanan terpisah, **Supabase wajib diisi**, karena layanan AI dan worker membaca klip dari Supabase dan tidak bisa membaca disk API.

## Deploy (Railway)

API online berjalan di Railway. Catatan penting:

1. Isi `NODE_ENV=production`, `JWT_SECRET`, `OWNER_USERS`, `CORS_ORIGIN` (alamat web, persis, tanpa garis miring), `AI_SERVICE_URL`, `RENDER_SERVICE_URL`, `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_BUCKET`, dan `UPLOAD_DIR=/tmp/uploads`.
2. Railway berada di belakang proxy. `app.set('trust proxy', 1)` di `src/app.js` memastikan alamat unggah dibentuk dengan `https://`. Tanpa itu browser memblokir unggahan sebagai *Mixed Content*.
3. Setelah mengubah variabel, klik **Deploy** dan tunggu status ACTIVE.
4. Pengiriman kode dilakukan dengan `railway up --service jotoast-api --ci` dari folder repo ini.
5. Bucket Supabase `jotoast-videos` harus berstatus **Public**.

## Struktur

```
src/
  server.js, app.js, config.js
  middleware/   auth, validate (Joi), errorHandler
  schemas/      aturan validasi Joi
  routes/       auth, uploads, contents, settings
  data/         store.js (memori), db.js (Postgres, opsional)
  services/     storage.js (Supabase Storage, opsional)
openapi.yaml    kontrak API, dipakai Swagger
```

## Batasan saat ini

- `price` belum bisa dikirim lewat API (tidak ada di `contentInputSchema`), jadi lencana harga belum aktif.
- `clipOrder` baru disimpan dan belum memicu render ulang.
- Kata sandi masih dari `OWNER_USERS` di `.env`, belum di-hash dan belum memakai tabel pengguna.
- Akun pemilik dikelola lewat variabel lingkungan, belum ada pendaftaran pengguna.
- Menu Pengaturan di aplikasi tidak dikerjakan sepenuhnya (cakupan dipotong).

## Aturan tim

- Jangan commit `.env` atau API key.
- Perubahan lewat branch dan Pull Request, tidak push langsung ke `main`.
- Perubahan endpoint harus diperbarui juga di `jotoast-docs/api/openapi.yaml`.