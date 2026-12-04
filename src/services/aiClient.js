import { config } from '../config.js';

// Memanggil layanan AI (jotoast-ai-service) untuk menyusun konsep editing.
// Mengembalikan { category, editingConcept, script, caption, usedFallback }.
export async function analyzeVideo(item) {
  const { input } = item;

  const body = {
    contentId: item.id,
    product: {
      productName: input.productName,
      description: input.description,
      promoGoal: input.promoGoal,
      contentType: input.contentType,
      platform: input.platform,
      videoStyle: input.videoStyle,
      videoKeys: input.videoKeys,
    },
    // clipId dibuat urut: c1, c2, ... (sama dengan yang dipakai layanan AI)
    clips: input.videoKeys.map((key, i) => ({ clipId: `c${i + 1}`, fileKey: key })),
  };
  if (item.instruction) body.instruction = item.instruction;

  const res = await fetch(`${config.aiServiceUrl}/analyze-video`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(config.aiTimeoutMs),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Layanan AI membalas ${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json();
}