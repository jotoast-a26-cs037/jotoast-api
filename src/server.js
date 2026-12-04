import app from './app.js';
import { config } from './config.js';
import { initDb } from './data/db.js';

try {
  await initDb();
} catch (err) {
  console.error('[db] gagal tersambung:', err.message);
  process.exit(1);
}

app.listen(config.port, () => {
  console.log(`Jotoast API berjalan di http://localhost:${config.port}/api/v1`);
});