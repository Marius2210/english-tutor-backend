import express from 'express';
import cors from 'cors';
import englishTutorRoutes from './routes/englishTutorRoutes.js';
import authRoutes from './routes/authRoutes.js';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Procesa formularios HTML tradicionales (form-data).
  // extended: true permite objetos y arrays en los datos del formulario
  app.use(express.urlencoded({ extended: true })); 

  app.use('/', authRoutes);
  app.use('/', englishTutorRoutes);

  // Ruta para verificar que el backend está corriendo
  app.get('/health', (_, res) => {
    res.json({ ok: true, service: 'english-tutor-backend' });
  });

  return app;
}
