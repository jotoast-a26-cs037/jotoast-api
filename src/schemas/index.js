import Joi from 'joi';

export const loginSchema = Joi.object({
  identifier: Joi.string().trim().required().messages({
    'any.required': 'Email atau username wajib diisi.',
    'string.empty': 'Email atau username wajib diisi.',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password wajib diisi.',
    'string.empty': 'Password wajib diisi.',
  }),
});

export const presignSchema = Joi.object({
  filename: Joi.string().trim().required(),
  contentType: Joi.string().required(),
  sizeBytes: Joi.number().integer().positive().required(),
  durationSeconds: Joi.number().positive(),
});

export const contentInputSchema = Joi.object({
  productName: Joi.string().trim().required().messages({
    'string.empty': 'Nama produk wajib diisi.',
    'any.required': 'Nama produk wajib diisi.',
  }),
  description: Joi.string().trim().required().messages({
    'string.empty': 'Deskripsi wajib diisi.',
    'any.required': 'Deskripsi wajib diisi.',
  }),
  promoGoal: Joi.string().trim().required().messages({
    'string.empty': 'Tujuan promosi wajib diisi.',
    'any.required': 'Tujuan promosi wajib diisi.',
  }),
  contentType: Joi.string().trim().required(),
  platform: Joi.string().valid('instagram', 'tiktok').required(),
  videoStyle: Joi.string().trim().required(),
  videoKeys: Joi.array().items(Joi.string()).min(1).max(5).required().messages({
    'array.min': 'Unggah minimal 1 video.',
    'array.max': 'Maksimal 5 video.',
  }),
});

export const contentPatchSchema = Joi.object({
  script: Joi.string(),
  caption: Joi.string(),
  clipOrder: Joi.array().items(Joi.string()),
}).min(1);

export const regenerateSchema = Joi.object({
  instruction: Joi.string().allow(''),
});

export const ratingSchema = Joi.object({
  rating: Joi.string().valid('sesuai', 'tidak_sesuai').required(),
});

export const settingsSchema = Joi.object({
  logoKey: Joi.string().allow(null, ''),
  slogan: Joi.string().allow(''),
  tone: Joi.string().allow(''),
});
