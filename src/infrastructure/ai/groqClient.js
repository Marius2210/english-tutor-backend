import Groq from 'groq-sdk';
import { config } from '../../config/env.js';

if (!config.groqApiKey) {
  throw new Error('Falta la variable de entorno GROQ_API_KEY');
}

export const groq = new Groq({
  apiKey: config.groqApiKey,
});
