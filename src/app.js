import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { config } from './config.js';

const app = express();
app.set('trust proxy', 1);

// Dokumentasi API (Swagger UI). Dipasang sebelum helmet() karena CSP bawaan helmet
// memblokir skrip inline milik Swagger UI. Halaman ini hanya berisi kontrak, tanpa data pengguna.
const here = path.dirname(fileURLToPath(import.meta.url));
const specPath = path.join(here, '..', 'openapi.yaml');
if (fs.existsSync(specPath)) {
  const spec = YAML.parse(fs.readFileSync(specPath, 'utf8'));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: 'Jotoast API' }));
} else {
  console.warn('[docs] openapi.yaml tidak ditemukan, Swagger UI dilewati.');
}

app.use(helmet());
app.use(cors({ origin: config.corsOrigin.split(',').map((o) => o.trim()) }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

export default app;