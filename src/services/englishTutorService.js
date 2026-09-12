import fs from 'fs';
import { groq } from '../infrastructure/ai/groqClient.js';
import { config } from '../config/env.js';
import { conversationRepository } from '../repository/conversationRepository.js';
import { demoSessionStore } from './demoSessionStore.js';

export class EnglishTutorService {

  // Transcripción (Audio a Texto)
  // Recibe la ruta del archivo de audio
  async processAudioLesson(audioPath, userId, conversationId = null, options = {}) {
    if (!audioPath) {
      throw new Error('No se recibió ningún archivo de audio.');
    }

    const isDemo = options.mode === 'demo';
    let currentConversationId = conversationId;

    if (isDemo && !demoSessionStore.canProcessMessage(userId)) {
      const error = new Error('Has alcanzado el límite de mensajes de la prueba.');
      error.status = 429;
      throw error;
    }

    if (isDemo) {
      currentConversationId = conversationId || userId;

      if (conversationId && conversationId !== userId) {
        throw new Error('La conversación demo no existe.');
      }
    } else if (currentConversationId) {
      const exists = await conversationRepository.conversationExists(conversationId, userId);

      if (!exists) {
        throw new Error('La conversación no existe')
      }

    } else {
      // Si no viene conversationId, creamos una conversación nueva.
      currentConversationId = await conversationRepository.createConversation(userId);
    }

    // Cargamos el historial de mensajes de esa conversación.
    const history = isDemo
      ? demoSessionStore.getHistory(userId)
      : await conversationRepository.getMessages(currentConversationId, userId);

    const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(audioPath),
      model: 'whisper-large-v3',
      language: 'en',
    });

    const userText = transcription.text;

    // Generación de respuesta con IA
    const systemPrompt = `
    You are an encouraging, friendly, and patient English tutor.
    Respond with valid JSON only, using this exact structure:
    {
      "reply": "Your natural response to the student",
      "correction": "A brief grammar correction, or null if there is no mistake",
      "feedback": "A short encouraging explanation"
    }

    Rules:
    - Use clear English suitable for a B1 learner.
    - Keep the reply short and engaging.
    - Ask an open-ended question in reply.
    - correction must be null when the student's grammar is correct.
    - Do not include markdown or text outside the JSON object.
    `;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.map((message) => ({
        role: message.Role,
        content: message.Content,
      })),
      { role: 'user', content: userText },
    ];

    const chatCompletion = await groq.chat.completions.create({
      model: config.groqModel,
      messages,
      reasoning_effort: 'low',
      temperature: 0.8,
      max_tokens: 300, // 200-230 palabras en inglés como máximo por cada mensaje.
      response_format: {
        type: 'json_object',
      },
    });

    const tutorResponse = JSON.parse(chatCompletion.choices[0].message.content);

    const aiText =
      typeof tutorResponse.reply === 'string' && tutorResponse.reply.trim()
        ? tutorResponse.reply.trim()
        : 'I am here to help you practice English.';

    console.log(JSON.stringify(tutorResponse.correction));
    console.log(JSON.stringify(tutorResponse.feedback));

    if (isDemo) {
      demoSessionStore.saveTurn(
        userId,
        userText,
        aiText,
        tutorResponse.correction,
        tutorResponse.feedback,
      );
    } else {
      await conversationRepository.saveTurn({
        conversationId: currentConversationId,
        userId,
        userText,
        aiText,
        correction: tutorResponse.correction,
        feedback: tutorResponse.feedback,
      });
    }

    return {
      conversationId: currentConversationId,
      userText,
      aiText,
      correction: tutorResponse.correction,
      feedback: tutorResponse.feedback,
    };
  }

  async processDemoAudioLesson(audioPath, sessionId, conversationId = null) {
    return this.processAudioLesson(audioPath, sessionId, conversationId, { mode: 'demo' });
  }
}

export const englishTutorService = new EnglishTutorService();
