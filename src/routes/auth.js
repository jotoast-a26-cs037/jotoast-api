import { Router } from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/errorHandler.js';
import { loginSchema } from '../schemas/index.js';

const router = Router();

// Maksimal 10 percobaan per 15 menit per alamat IP.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(new AppError(429, 'TOO_MANY_REQUESTS', 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.')),
});

// Perbandingan waktu-konstan, supaya isi/panjang password tidak bocor lewat waktu respons.
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Kerangka: akun pemilik dibaca dari OWNER_USERS di .env.
// TODO: pindahkan ke tabel pengguna dengan password ber-hash (bcrypt).
router.post('/login', loginLimiter, validate(loginSchema), (req, res, next) => {
  const { identifier, password } = req.body;
  const user = config.ownerUsers.find((u) => u.username === identifier);
  const ok = user ? safeEqual(user.password, password) : safeEqual('x', password);
  if (!user || !ok) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Username atau password salah.'));
  }
  const token = jwt.sign({ sub: user.username }, config.jwtSecret, {
    expiresIn: '8h',
    algorithm: 'HS256',
  });
  res.json({ token, user: { id: user.username, name: user.username } });
});

export default router;