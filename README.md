# jotoast-api

Backend Express (Joi, `/api/v1`) untuk aplikasi promosi AI Jotoast.
Kontrak API ada di `openapi.yaml` (v1.1.0), yang disalin dari repo
`jotoast-docs` (`api/openapi.yaml`). Kalau endpoint berubah, perbarui di kedua tempat.

## Dokumentasi API (Swagger)

Setelah server jalan, buka http://localhost:3000/api/docs.
Halaman ini dibaca dari `openapi.yaml` di akar repo. Nodemon tidak memantau
file `.yaml`, jadi ketik `rs` di terminal `npm run dev` setelah mengubahnya.

Grup endpoint: Sistem, Auth, Upload, Konten, Pengaturan (13 path).

## Menjalankan

```bash
npm install
cp .env.example .env     # lalu isi nilainya
npm run dev
```

Cek: http://localhost:3000/api/v1/health

Login uji (nilai dari `OWNER_USERS` di `.env`): `POST /api/v1/auth/login`
dengan body `{"identifier":"pemilik1","password":"..."}`.
Untuk uji frontend tanpa login, set `AUTH_DISABLED=true`.

### Variabel lingkungan

Salin `.env.example` menjadi `.env`, lalu isi. Jangan commit `.env`.

| Variabel | Fungsi | Nilai bawaan |
|---|---|---|
| `PORT` | Port server API | `3000` |
| `JWT_SECRET` | Kunci penandatangan token. Minimal 32 karakter dan bukan nilai bawaan, kalau tidak server menolak jalan | `dev-secret-ganti-di-env` (ditolak oleh pengaman) |
| `CORS_ORIGIN` | Alamat frontend yang diizinkan | `http://localhost:5173` |
| `OWNER_USERS` | Akun pemilik, format `user1:pass1,user2:pass2`. Server menolak jalan jika kosong atau masih memakai password bawaan | `pemilik1:password123` (ditolak oleh pengaman) |
| `MAX_UPLOAD_MB` | Batas ukuran satu berkas unggahan (MB) | `100` |
| `AUTH_DISABLED` | `true` hanya untuk uji lokal tanpa login. Ditolak saat `NODE_ENV=production` | `false` |
| `AI_SERVICE_URL` | Alamat `jotoast-ai-service` | `http://localhost:8000` |
| `AI_TIMEOUT_MS` | Batas waktu menunggu layanan AI (ms) | `180000` |
| `RENDER_SERVICE_URL` | Alamat `jotoast-render-worker` | `http://127.0.0.1:3001` |
| `UPLOAD_DIR` | Folder penyimpanan unggahan mode lokal | `../jotoast-ai-service/samples` |
| `DATABASE_URL` | Alamat koneksi database Postgres | tanpa bawaan |
| `SUPABASE_URL` | Alamat proyek Supabase untuk storage | tanpa bawaan |
| `SUPABASE_SERVICE_KEY` | Kunci service Supabase (rahasia, jangan dibagikan) | tanpa bawaan |
| `SUPABASE_BUCKET` | Nama bucket video | `jotoast-videos` |
| `NODE_ENV` | Isi `production` saat deploy | tidak diatur |

## Alur singkat

1. `POST /uploads/presign` memberi URL unggah. Di mode lokal, file dikirim lewat
   `PUT /uploads/local/{fileKey}?token=...` (publik, wajib token dari presign).
2. `POST /contents` membuat konten, memanggil `jotoast-ai-service` (Gemini), lalu
   `jotoast-render-worker` (FFmpeg).
3. Status konten dipantau lewat `GET /contents/{id}`. Hasil diunduh lewat
   `GET /contents/{id}/download`.

Kode error yang dipakai antara lain 429 `TOO_MANY_REQUESTS` (login),
502 `STORAGE_ERROR`, 400 `FILE_TOO_LARGE` dan `UNSUPPORTED_FORMAT` (unggah), serta 404 pada `/contents/{id}`.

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
- Password masih dari `OWNER_USERS` di `.env`, belum di-hash dan belum memakai tabel pengguna.
- Data konten disimpan di Postgres (Supabase) jika `DATABASE_URL` diisi. Jika kosong, data hanya di memori dan hilang saat server berhenti. Proses yang terputus saat server mati ditandai `gagal` agar bisa dicoba ulang.
- Video disimpan di Supabase Storage jika `SUPABASE_URL` dan `SUPABASE_SERVICE_KEY` diisi. Jika kosong, aplikasi memakai folder lokal (`UPLOAD_DIR`).
- Deploy: belum dilakukan, aplikasi dijalankan lokal.

## Aturan tim

- Jangan commit `.env` atau API key.
- Perubahan lewat branch dan Pull Request, tidak push langsung ke `main`.
- Perubahan endpoint harus diperbarui juga di `jotoast-docs/api/openapi.yaml`.