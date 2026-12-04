import 'dotenv/config';
import pg from 'pg';
import { contents, settings } from './store.js';

let pool = null;

// Menyimpan seluruh item konten sebagai satu baris JSONB.
export async function initDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log('[db] DATABASE_URL kosong, data hanya disimpan di memori.');
    return;
  }
  pool = new pg.Pool({ connectionString: url, ssl: { rejectUnauthorized: false }, max: 5 });

  await pool.query(`CREATE TABLE IF NOT EXISTS contents (
    id TEXT PRIMARY KEY,
    started_at BIGINT NOT NULL,
    data JSONB NOT NULL
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS app_settings (
    id INT PRIMARY KEY,
    data JSONB NOT NULL
  )`);

  const { rows } = await pool.query('SELECT data FROM contents ORDER BY started_at');
  for (const { data: item } of rows) {
    // Proses yang terputus saat server mati ditandai gagal agar bisa dicoba ulang.
    if (item.status === 'menunggu' || item.status === 'memproses') {
      item.status = 'gagal';
      item.progress = 0;
      item.error = { code: 'INTERRUPTED', message: 'Proses terputus. Silakan coba lagi.' };
      await saveContent(item);
    }
    contents.set(item.id, item);
  }

  const s = await pool.query('SELECT data FROM app_settings WHERE id = 1');
  if (s.rows[0]) Object.assign(settings, s.rows[0].data);

  console.log(`[db] tersambung, ${rows.length} konten dimuat.`);
}

export async function saveContent(item) {
  if (!pool) return;
  try {
    await pool.query(
      `INSERT INTO contents (id, started_at, data) VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET started_at = EXCLUDED.started_at, data = EXCLUDED.data`,
      [item.id, item.startedAt, JSON.stringify(item)],
    );
  } catch (err) {
    console.error(`[db] gagal simpan ${item.id}:`, err.message);
  }
}

export async function removeContent(id) {
  if (!pool) return;
  try {
    await pool.query('DELETE FROM contents WHERE id = $1', [id]);
  } catch (err) {
    console.error(`[db] gagal hapus ${id}:`, err.message);
  }
}

export async function saveSettings() {
  if (!pool) return;
  try {
    await pool.query(
      `INSERT INTO app_settings (id, data) VALUES (1, $1)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
      [JSON.stringify(settings)],
    );
  } catch (err) {
    console.error('[db] gagal simpan pengaturan:', err.message);
  }
}