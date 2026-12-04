import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/errorHandler.js';
import { presignSchema } from '../schemas/index.js';
import { uploadMeta } from '../data/store.js';

const router = Router();

export const ALLOWED_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'image/png',
  'image/jpeg',
];

// Unggah lokal: alamat unggah menunjuk ke API ini sendiri (PUT /uploads/local/:fileKey).
// TODO: ganti dengan presigned URL storage sungguhan (Cloudflare R2 / S3 / Supabase).
router.post('/presign', validate(presignSchema), (req, res, next) => {
  const { filename, contentType, sizeBytes, durationSeconds } = req.body;
  if (!ALLOWED_TYPES.includes(contentType)) {
    return next(new AppError(400, 'UNSUPPORTED_FORMAT', 'Format berkas tidak didukung.'));
  }
  if (sizeBytes > config.maxUploadMb * 1024 * 1024) {
    return next(
      new AppError(400, 'FILE_TOO_LARGE', `Ukuran berkas maksimal ${config.maxUploadMb} MB.`),
    );
  }
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileKey = `${Date.now()}_${safeName}`;
  if (durationSeconds) uploadMeta.set(fileKey, { durationSeconds });

  // Token berlaku 15 menit dan hanya sah untuk fileKey ini
  const token = jwt.sign({ fileKey, purpose: 'upload' }, config.jwtSecret, {
    expiresIn: '15m',
  });
  const base = `${req.protocol}://${req.get('host')}/api/v1`;
  res.json({
    uploadUrl: `${base}/uploads/local/${encodeURIComponent(fileKey)}?token=${token}`,
    fileKey,
    expiresInSeconds: 900,
  });
});

export default router;