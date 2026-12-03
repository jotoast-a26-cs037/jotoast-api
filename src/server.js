import app from './app.js';
import { config } from './config.js';

app.listen(config.port, () => {
  console.log(`Jotoast API berjalan di http://localhost:${config.port}/api/v1`);
});
