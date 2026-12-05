import { Router } from 'express';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from '../middleware/errorHandler.js';
import { ALLOWED_TYPES } from './uploads.js';
import { storageEnabled, uploadObject, uploadObjectPath } from '../services/storage.js';

const router = Router();

// Publik (tanpa login), tetapi wajib membawa token dari /uploads/presign.
// Berkas disimpan di folder lokal (dibaca layanan AI) dan, bila Supabase aktif,
// juga diunggah ke Supabase Storage (dibaca render worker).
router.put(
  '/:fileKey',
  express.raw({ type: () => true, limit: `${config.maxUploadMb}mb` }),
  async (req, res, next) => {
    try {
      const fileKey = path.basename(req.params.fileKey); // cegah keluar dari folder
      let payload;
      try {
        payload = jwt.verify(String(req.query.token || ''), config.jwtSecret);
      } catch {
        throw new AppError(401, 'UNAUTHORIZED', 'Token unggah tidak valid atau kedaluwarsa.');
      }
      if (payload.purpose !== 'upload' || payload.fileKey !== fileKey) {
        throw new AppError(401, 'UNAUTHORIZED', 'Token unggah tidak cocok dengan berkas.');
      }
      const type = (req.headers['content-type'] || '').split(';')[0].trim();
      if (!ALLOWED_TYPES.includes(type)) {
        throw new AppError(400, 'UNSUPPORTED_FORMAT', 'Format berkas tidak didukung.');
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Berkas kosong.');
      }
      await fs.mkdir(config.uploadDir, { recursive: true });
      await fs.writeFile(path.join(config.uploadDir, fileKey), req.body);

      if (storageEnabled()) {
        try {
          await uploadObject(uploadObjectPath(fileKey), req.body, type);
        } catch (err) {
          console.error('[storage] gagal unggah:', err.message);
          throw new AppError(502, 'STORAGE_ERROR', 'Gagal menyimpan video ke penyimpanan.');
        }
      }
      res.status(200).json({ fileKey });
    } catch (err) {
      next(err);
    }
  },
);

export default router;