import { config } from '../config.js';

export async function renderContent(concept) {
  const res = await fetch(`${config.renderServiceUrl}/render`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ concept }),
    signal: AbortSignal.timeout(280000),
  });
  if (!res.ok) throw new Error(`Render membalas ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}