const sessions = new Map();

const SESSION_TTL_MS = 30 * 60 * 1000;
const MAX_MESSAGES = 5;

function getSession(sessionId) {
  const session = sessions.get(sessionId);

  if (!session || session.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }

  return session;
}

export const demoSessionStore = {
  create(sessionId) {
    sessions.set(sessionId, {
      history: [],
      messageCount: 0,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });
  },

  getHistory(sessionId) {
    return getSession(sessionId)?.history || null;
  },

  canProcessMessage(sessionId) {
    const session = getSession(sessionId);
    return Boolean(session && session.messageCount < MAX_MESSAGES);
  },

  saveTurn(sessionId, userText, aiText, correction, feedback) {
    const session = getSession(sessionId);

    if (!session) {
      return false;
    }

    session.history.push(
      { Role: 'user', Content: userText },
      { Role: 'assistant', Content: aiText },
    );
    session.messageCount += 1;
    return true;
  },

  maxMessages: MAX_MESSAGES,
};