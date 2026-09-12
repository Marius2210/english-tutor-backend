import fs from 'fs';
import { englishTutorService } from '../services/englishTutorService.js';
import { conversationRepository } from '../repository/conversationRepository.js';

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const englishTutorController = {

  async processChat(req, res) {
    let audioPath = null;

    try {
      if (!req.file || req.file.size === 0) {
        return res.status(400).json({ error: 'No se recibió ningún archivo de audio.' });
      }

      const conversationId = req.body?.conversationId || null;

      if (conversationId && !uuidRegex.test(conversationId)) {
        return res.status(400).json({
          error: 'El conversationId no tiene un formato válido.',
        });
      }

      audioPath = req.file.path;

      const result = await englishTutorService.processAudioLesson(
        audioPath,
        req.user.id,
        conversationId
      );

      return res.json(result);
    } catch (error) {
      console.error('Error en el servidor:', error);

      const status = error?.status || 500;
      const message = error?.message || 'Hubo un error procesando tu tutoría de voz.';

      return res.status(status).json({
        error: 'Hubo un error procesando tu tutoría de voz.',
        detail: message,
      });
    } finally {
      if (audioPath && typeof audioPath === 'string') {
        try {
          if (fs.existsSync(audioPath)) {
            fs.unlinkSync(audioPath);
          }
        } catch (cleanupError) {
          console.error('Error limpiando archivo temporal:', cleanupError);
        }
      }
    }
  },

  async processDemoChat(req, res) {
    let audioPath = null;

    try {
      if (!req.file || req.file.size === 0) {
        return res.status(400).json({ error: 'No se recibió ningún archivo de audio.' });
      }

      const conversationId = req.body?.conversationId || null;

      if (conversationId && !uuidRegex.test(conversationId)) {
        return res.status(400).json({
          error: 'El conversationId no tiene un formato válido.',
        });
      }

      audioPath = req.file.path;

      const result = await englishTutorService.processDemoAudioLesson(
        audioPath,
        req.demoSessionId,
        conversationId
      );

      return res.json(result);
    } catch (error) {
      if (error?.status === 429) {
        console.warn('Límite de sesión demo alcanzado.');
      } else {
        console.error('Error en el chat demo:', error);
      }

      const status = error?.status || 500;
      const message = error?.message || 'Hubo un error procesando tu tutoría de prueba.';

      return res.status(status).json({
        error: 'Hubo un error procesando tu tutoría de prueba.',
        detail: message,
      });
    } finally {
      if (audioPath && typeof audioPath === 'string') {
        try {
          if (fs.existsSync(audioPath)) {
            fs.unlinkSync(audioPath);
          }
        } catch (cleanupError) {
          console.error('Error limpiando archivo temporal:', cleanupError);
        }
      }
    }
  },

  async getConversations(req, res) {
    try {
      const requestedLimit = Number.parseInt(req.query.limit, 10) || 50;
      const limit = Math.min(Math.max(requestedLimit, 1), 100);

      const conversations =
        await conversationRepository.getConversationsByUser(
          req.user.id,
          limit
        );

      return res.json({
        conversations,
      });
    } catch (error) {
      console.error('Error obteniendo conversaciones:', error);

      return res.status(500).json({
        error: 'No se pudieron obtener las conversaciones.',
      });
    }
  },

  async getConversationMessages(req, res) {
    const { conversationId } = req.params;

    if (!uuidRegex.test(conversationId)) {
      return res.status(400).json({
        error: 'El conversationId no tiene un formato válido.',
      });
    }

    try {
      const exists = await conversationRepository.conversationExists(
        conversationId,
        req.user.id
      );

      if (!exists) {
        return res.status(404).json({
          error: 'La conversación no existe.',
        });
      }

      const requestedLimit = Number.parseInt(req.query.limit, 10) || 20;
      const limit = Math.min(Math.max(requestedLimit, 1), 100);
      const messages = await conversationRepository.getMessages(
        conversationId,
        req.user.id,
        limit
      );

      return res.json({
        messages,
      });
    } catch (error) {
      console.error('Error obteniendo mensajes:', error);

      return res.status(500).json({
        error: 'No se pudieron obtener los mensajes de la conversación.',
      });
    }
  },
};
