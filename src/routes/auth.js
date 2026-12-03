import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/errorHandler.js';
import { loginSchema } from '../schemas/index.js';

const router = Router();

// Kerangka: akun pemilik dibaca dari OWNER_USERS di .env.
// TODO: pindahkan ke tabel pengguna dengan password ber-hash (bcrypt).
router.post('/login', validate(loginSchema), (req, res, next) => {
  const { identifier, password } = req.body;
  const user = config.ownerUsers.find(
    (u) => u.username === identifier && u.password === password,
  );
  if (!user) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Username atau password salah.'));
  }
  const token = jwt.sign({ sub: user.username }, config.jwtSecret, { expiresIn: '8h' });
  res.json({ token, user: { id: user.username, name: user.username } });
});

export default router;
