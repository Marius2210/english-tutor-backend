import { createApp } from './src/app.js';
import { config } from './src/config/env.js';

const app = createApp();

app.listen(config.port, () => {
  console.log(`Servidor escuchando en http://localhost:${config.port}`);
});