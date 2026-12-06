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
import { saveContent, removeContent } from '../data/db.js';
import { analyzeVideo } from '../services/aiClient.js';
import { renderContent } from '../services/renderClient.js';

const router = Router();

// Menjalankan analisis lalu render di belakang layar. Status disimpan di item,
// jadi frontend cukup polling GET /contents/:id.
async function runAnalysis(item) {
  const runId = (item.runId += 1);
  item.status = 'memproses';
  item.progress = 30;
  item.error = null;
  item.result = null;
  item.videoUrl = null;
  await saveContent(item);

  // true bila item dihapus atau ada analisis yang lebih baru
  const stale = () => item.runId !== runId || contents.get(item.id) !== item;

  try {
    const result = await analyzeVideo(item);
    if (stale()) return;
    item.result = result;
    item.progress = 70;
    await saveContent(item);

    // Render gagal tidak menggagalkan konten: naskah dan caption tetap tampil.
    try {
      const { videoUrl } = await renderContent(
        result.editingConcept,
        {
          contentId: item.id,
          category: item.input.contentType || result.category,
          productName: item.input.productName,
        },
        item.overrides?.script ?? result.script,
      );
      if (stale()) return;
      item.videoUrl = videoUrl;
    } catch (err) {
      console.error(`[render ${item.id}] gagal:`, err.message);
    }

    if (stale()) return;
    item.status = 'berhasil';
    item.progress = 100;
    await saveContent(item);
  } catch (err) {
    if (stale()) return;
    console.error(`[analisis ${item.id}] gagal:`, err.message);
    item.status = 'gagal';
    item.progress = 0;
    item.error = {
      code: 'AI_SERVICE_ERROR',
      message: 'Analisis video gagal. Silakan coba lagi.',
    };
    await saveContent(item);
  }
}

function view(item) {
  const done = item.status === 'berhasil';
  const result = done
    ? { ...item.result, videoUrl: item.videoUrl, ...item.overrides }
    : {};
  return {
    id: item.id,
    status: item.status,
    progress: item.progress,
    input: item.input,
    ...result,
    rating: item.rating,
    error: item.error,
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
    instruction: null,
    startedAt: Date.now(),
    createdAt: new Date().toISOString(),
    status: 'menunggu',
    progress: 10,
    runId: 0,
    result: null,
    videoUrl: null,
    error: null,
    overrides: {},
    clipOrder: null,
    rating: null,
  };
  contents.set(item.id, item);
  runAnalysis(item); // sengaja tidak di-await: balasan 202 langsung dikirim
  res.status(202).json({ id: item.id, status: 'menunggu' });
});

router.get('/:id', (req, res) => {
  res.json(view(getOr404(req.params.id)));
});

router.patch('/:id', validate(contentPatchSchema), async (req, res) => {
  const item = getOr404(req.params.id);
  const { script, caption, clipOrder } = req.body;
  if (script !== undefined) item.overrides.script = script;
  if (caption !== undefined) item.overrides.caption = caption;
  // TODO: clipOrder belum memicu render ulang.
  if (clipOrder !== undefined) item.clipOrder = clipOrder;
  await saveContent(item);
  res.json(view(item));
});

router.delete('/:id', async (req, res) => {
  getOr404(req.params.id);
  contents.delete(req.params.id);
  await removeContent(req.params.id);
  res.status(204).end();
});

router.post('/:id/regenerate', validate(regenerateSchema), (req, res) => {
  const item = getOr404(req.params.id);
  item.instruction = req.body.instruction || null;
  item.overrides = {};
  item.startedAt = Date.now();
  runAnalysis(item);
  res.status(202).json({ id: item.id, status: 'menunggu' });
});

router.post('/:id/retry', (req, res) => {
  const item = getOr404(req.params.id);
  item.startedAt = Date.now();
  runAnalysis(item);
  res.status(202).json({ id: item.id, status: 'menunggu' });
});

router.post('/:id/rating', validate(ratingSchema), async (req, res) => {
  const item = getOr404(req.params.id);
  item.rating = req.body.rating;
  await saveContent(item);
  res.json({ id: item.id, rating: item.rating });
});

router.get('/:id/download', (req, res, next) => {
  const item = getOr404(req.params.id);
  if (item.status !== 'berhasil' || !item.videoUrl) {
    return next(new AppError(400, 'VALIDATION_ERROR', 'Video belum tersedia.'));
  }
  res.json({ downloadUrl: item.videoUrl });
});

export default router;