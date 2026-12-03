# jotoast-api

Backend Express (Joi, `/api/v1`) untuk aplikasi promosi AI Jotoast.
Mengikuti kontrak di repo `jotoast-docs` (`api/openapi.yaml`).

## Status

Kerangka. Semua endpoint di kontrak sudah ada dan membalas **data contoh**
(disimpan di memori, hilang saat server restart). Status konten disimulasikan:
menunggu -> memproses -> berhasil dalam sekitar 8 detik.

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

## Struktur

```
src/
  server.js, app.js, config.js
  middleware/   auth, validate (Joi), errorHandler
  schemas/      aturan validasi Joi
  routes/       auth, uploads, contents, settings
  data/         penyimpanan sementara (memori)
```

## Yang masih TODO

- Database (Neon/PostgreSQL) menggantikan `src/data/store.js`
- Presigned URL ke storage sungguhan (`routes/uploads.js`)
- Panggil `jotoast-ai-service` dan `jotoast-render-worker` (`routes/contents.js`)
- Password ber-hash (bcrypt) dan tabel pengguna (`routes/auth.js`)
- Validasi JSON konsep editing sebelum render
- Menyamakan daftar `contentType` / `videoStyle` dengan kontrak

## Aturan tim

- Jangan commit `.env` atau API key.
- Perubahan lewat branch dan Pull Request, tidak push langsung ke `main`.
- Perubahan endpoint harus diperbarui juga di `jotoast-docs/api/openapi.yaml`.
