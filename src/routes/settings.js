import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { settingsSchema } from '../schemas/index.js';
import { settings } from '../data/store.js';

const router = Router();

router.get('/', (req, res) => res.json(settings));

router.put('/', validate(settingsSchema), (req, res) => {
  Object.assign(settings, req.body);
  res.json(settings);
});

export default router;
