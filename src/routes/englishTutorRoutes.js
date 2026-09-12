import express from 'express';
import multer from 'multer'; // middleware para manejar archivos subidos (audio)
import path from 'path'; // para crear y verificar carpetas
import fs from 'fs'; // para crear y verificar carpetas
import { englishTutorController } from '../controllers/englishTutorController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authenticateDemo } from '../middleware/authenticateDemo.js';

const router = express.Router();

// Configuración de la carpeta donde se guardan los archivos
const uploadDir = path.resolve('uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configuración de multer (almacenamiento de archivos)
const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });

// URL donde se envía el audio
router.post('/api/chat', authenticate, upload.single('audio'), englishTutorController.processChat);
// URL donde se envía el audio en Modo demo
router.post('/api/demo/chat', authenticateDemo, upload.single('audio'), englishTutorController.processDemoChat);

router.get('/api/conversations', authenticate, englishTutorController.getConversations);
router.get('/api/conversations/:conversationId/messages', authenticate, englishTutorController.getConversationMessages);

export default router;
