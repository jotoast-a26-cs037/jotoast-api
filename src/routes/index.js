import localUploadRoutes from './localUpload.js';
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import authRoutes from './auth.js';
import uploadRoutes from './uploads.js';
import contentRoutes from './contents.js';
import settingsRoutes from './settings.js';

const router = Router();

// Publik
router.get('/health', (req, res) => res.json({ status: 'ok', service: 'jotoast-api' }));
router.use('/auth', authRoutes);
router.use('/uploads/local', localUploadRoutes);

// Wajib login
router.use(requireAuth);
router.use('/uploads', uploadRoutes);
router.use('/contents', contentRoutes);
router.use('/settings', settingsRoutes);

export default router;
