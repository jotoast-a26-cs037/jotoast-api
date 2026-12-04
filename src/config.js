import 'dotenv/config';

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
};
