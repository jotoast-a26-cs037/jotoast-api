import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  contentInputSchema,
  contentPatchSchema,
  regenerateSchema,
  ratingSchema,
} from '../schemas/index.js';
import { contents, nextId } from '../data/store.js';

const router = Router();

// Hasil contoh. TODO: ganti dengan hasil asli dari layanan AI (jotoast-ai-service)
// dan worker render (jotoast-render-worker).
function sampleResult(item) {
  return {
    category: 'promosi_menu',
    editingConcept: {
      clips: item.input.videoKeys.map((key, i) => ({
        clipId: `clip_${i + 1}`,
        sourceKey: key,
        startSeconds: 0,
        endSeconds: 5,
        overlayText: i === 0 ? item.input.productName : '',
        transition: 'fade',
      })),
      music: { track: 'default', volume: 0.3 },
      totalDurationSeconds: item.input.videoKeys.length * 5,
    },
    script: `Contoh naskah untuk ${item.input.productName}.`,
    caption: `Contoh caption untuk ${item.input.productName} #jotoast`,
    videoUrl: 'https://storage.example.invalid/results/sample.mp4',
  };
}

// Simulasi status berjalan: menunggu (0-3 dtk) -> memproses (3-8 dtk) -> berhasil.
function view(item) {
  const elapsed = Date.now() - item.startedAt;
  let status = 'berhasil';
  let progress = 100;
  if (elapsed < 3000) {
    status = 'menunggu';
    progress = 10;
  } else if (elapsed < 8000) {
    status = 'memproses';
    progress = 50;
  }
  const done = status === 'berhasil';
  const result = done ? { ...sampleResult(item), ...item.overrides } : {};
  return {
    id: item.id,
    status,
    progress,
    input: item.input,
    ...result,
    rating: item.rating,
    error: null,
    createdAt: item.createdAt,
  };
}

function getOr404(id) {
  const item = contents.get(id);
  if (!item) throw new AppError(404, 'NOT_FOUND', 'Konten tidak ditemukan.');
  return item;
}

router.get('/', (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const all = [...contents.values()].sort((a, b) => b.startedAt - a.startedAt);
  const items = all.slice((page - 1) * limit, page * limit).map(view);
  res.json({ items, total: all.length });
});

router.post('/', validate(contentInputSchema), (req, res) => {
  const item = {
    id: nextId(),
    input: req.body,
    startedAt: Date.now(),
    createdAt: new Date().toISOString(),
    overrides: {},
    rating: null,
  };
  contents.set(item.id, item);
  res.status(202).json({ id: item.id, status: 'menunggu' });
});

router.get('/:id', (req, res) => {
  res.json(view(getOr404(req.params.id)));
});

router.patch('/:id', validate(contentPatchSchema), (req, res) => {
  const item = getOr404(req.params.id);
  const { script, caption, clipOrder } = req.body;
  if (script !== undefined) item.overrides.script = script;
  if (caption !== undefined) item.overrides.caption = caption;
  if (clipOrder !== undefined) item.startedAt = Date.now(); // simulasi render ulang
  res.json(view(item));
});

router.delete('/:id', (req, res) => {
  getOr404(req.params.id);
  contents.delete(req.params.id);
  res.status(204).end();
});

router.post('/:id/regenerate', validate(regenerateSchema), (req, res) => {
  const item = getOr404(req.params.id);
  item.startedAt = Date.now();
  item.overrides = {};
  res.status(202).json({ id: item.id, status: 'menunggu' });
});

router.post('/:id/retry', (req, res) => {
  const item = getOr404(req.params.id);
  item.startedAt = Date.now();
  res.status(202).json({ id: item.id, status: 'menunggu' });
});

router.post('/:id/rating', validate(ratingSchema), (req, res) => {
  const item = getOr404(req.params.id);
  item.rating = req.body.rating;
  res.json({ id: item.id, rating: item.rating });
});

router.get('/:id/download', (req, res, next) => {
  const item = getOr404(req.params.id);
  if (view(item).status !== 'berhasil') {
    return next(new AppError(400, 'VALIDATION_ERROR', 'Video belum selesai diproses.'));
  }
  res.json({ downloadUrl: sampleResult(item).videoUrl });
});

export default router;
