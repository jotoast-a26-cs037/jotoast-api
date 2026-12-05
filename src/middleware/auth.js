import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from './errorHandler.js';

export function requireAuth(req, res, next) {
  if (config.authDisabled) return next();
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Silakan masuk terlebih dahulu.'));
  }
  try {
    req.user = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    next();
  } catch {
    next(new AppError(401, 'UNAUTHORIZED', 'Sesi tidak valid atau sudah berakhir.'));
  }
}
