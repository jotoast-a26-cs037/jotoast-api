import 'dotenv/config';
import path from 'node:path';

export const config = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-ganti-di-env',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  ownerUsers: (process.env.OWNER_USERS || 'pemilik1:password123')
    .split(',')
    .map((pair) => {
      const [username, ...rest] = pair.trim().split(':');
      return { username, password: rest.join(':') };
    }),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 100,
  authDisabled: process.env.AUTH_DISABLED === 'true',
  aiServiceUrl: process.env.AI_SERVICE_URL || 'http://localhost:8000',
  aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS) || 180000,
  // Folder tujuan unggahan. Harus sama dengan SAMPLES_DIR milik jotoast-ai-service.
  uploadDir: process.env.UPLOAD_DIR || path.resolve('..', 'jotoast-ai-service', 'samples'),
  renderServiceUrl: process.env.RENDER_SERVICE_URL || 'http://127.0.0.1:3001',
};