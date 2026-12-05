import { config } from '../config.js';

// meta (opsional): { contentId, category, productName }, dipakai worker untuk menata folder hasil.
export async function renderContent(concept, meta = {}) {
  const res = await fetch(`${config.renderServiceUrl}/render`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ concept, meta }),
    signal: AbortSignal.timeout(280000),
  });
  if (!res.ok) throw new Error(`Render membalas ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}