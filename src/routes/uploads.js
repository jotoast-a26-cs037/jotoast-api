import { Router } from 'express';
import { config } from '../config.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/errorHandler.js';
import { presignSchema } from '../schemas/index.js';

const router = Router();

const ALLOWED_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'image/png',
  'image/jpeg',
];

// Kerangka: URL unggah masih palsu.
// TODO: buat presigned URL sungguhan ke storage (Cloudflare R2 / S3 / Supabase).
router.post('/presign', validate(presignSchema), (req, res, next) => {
  const { filename, contentType, sizeBytes } = req.body;
  if (!ALLOWED_TYPES.includes(contentType)) {
    return next(new AppError(400, 'UNSUPPORTED_FORMAT', 'Format berkas tidak didukung.'));
  }
  if (sizeBytes > config.maxUploadMb * 1024 * 1024) {
    return next(
      new AppError(400, 'FILE_TOO_LARGE', `Ukuran berkas maksimal ${config.maxUploadMb} MB.`),
    );
  }
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileKey = `uploads/${Date.now()}_${safeName}`;
  res.json({
    uploadUrl: `https://storage.example.invalid/${fileKey}`,
    fileKey,
    expiresInSeconds: 900,
  });
});

export default router;
