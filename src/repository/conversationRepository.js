import { getDbPool, sql } from '../infrastructure/database/sqlServer.js';

export const conversationRepository = {

  // Crear una conversacion vacía  
  async createConversation(userId) {
    const pool = await getDbPool();

    const result = await pool.request()
      .input('userId', sql.UniqueIdentifier, userId)
      .query(`
      INSERT INTO Conversations (UserId)
      OUTPUT INSERTED.Id
      VALUES (@userId);
    `);

    return result.recordset[0].Id;
  },

  // Obtener conversaciones por id de usuario
  async getConversationsByUser(userId, limit = 50) {
    const pool = await getDbPool();

    const result = await pool.request()
      .input('userId', sql.UniqueIdentifier, userId)
      .input('limit', sql.Int, limit)
      .query(`
      SELECT TOP (@limit)
        c.Id AS conversationId,
        c.CreatedAt,
        c.UpdatedAt,
        COUNT(m.Id) AS messageCount,
        lastMessage.Role AS lastMessageRole,
        lastMessage.Content AS lastMessageContent
      FROM Conversations c
      LEFT JOIN Messages m
        ON m.ConversationId = c.Id
      OUTER APPLY (
        SELECT TOP 1
          m2.Role,
          m2.Content
        FROM Messages m2
        WHERE m2.ConversationId = c.Id
        ORDER BY m2.CreatedAt DESC, m2.Id DESC
      ) AS lastMessage
      WHERE c.UserId = @userId
      GROUP BY
        c.Id,
        c.CreatedAt,
        c.UpdatedAt,
        lastMessage.Role,
        lastMessage.Content
      ORDER BY c.UpdatedAt DESC, c.CreatedAt DESC;
    `);

    return result.recordset;
  },

  // Verificar si existe una conversación
  async conversationExists(conversationId, userId) {
    const pool = await getDbPool();

    const result = await pool.request()
      .input('conversationId', sql.UniqueIdentifier, conversationId)
      .input('userId', sql.UniqueIdentifier, userId)
      .query(`
        SELECT COUNT(*) AS total
        FROM Conversations
        WHERE Id = @conversationId
          AND UserId = @userId;
      `);

    return result.recordset[0].total > 0;
  },

  // Obtener mensajes
  async getMessages(conversationId, userId, limit = 20) {
    const pool = await getDbPool();

    const result = await pool.request()
      .input('conversationId', sql.UniqueIdentifier, conversationId)
      .input('userId', sql.UniqueIdentifier, userId)
      .input('limit', sql.Int, limit)
      .query(`
      SELECT TOP (@limit)
        m.Role, m.Content, m.Correction, m.Feedback, m.CreatedAt
      FROM Messages m
      INNER JOIN Conversations c ON c.Id = m.ConversationId
      WHERE m.ConversationId = @conversationId
        AND c.UserId = @userId
      ORDER BY m.CreatedAt DESC, m.Id DESC;
    `);

    return result.recordset.reverse();
  },

  // Guardar una interacción completa con transacciones
  // Si todas las operaciones funcionan, se confirman
  // Si una falla, se deshacen todas
  async saveTurn({
    conversationId,
    userId,
    userText,
    aiText,
    correction,
    feedback,
  }) {
    const ownsConversation = await this.conversationExists(conversationId, userId);

    if (!ownsConversation) {
      const error = new Error('La conversación no existe.');
      error.status = 404;
      throw error;
    }

    const pool = await getDbPool();
    const transaction = new sql.Transaction(pool);

    try {
      await transaction.begin();

      // Inserción del mensaje del usuario
      await new sql.Request(transaction)
        .input('conversationId', sql.UniqueIdentifier, conversationId)
        .input('content', sql.NVarChar(sql.MAX), userText)
        .query(`
          INSERT INTO Messages (
            ConversationId,
            Role,
            Content
          )
          VALUES (
            @conversationId,
            'user',
            @content
          );
        `);

      // Inserción del mensaje del asistente
      await new sql.Request(transaction)
        .input('conversationId', sql.UniqueIdentifier, conversationId)
        .input('content', sql.NVarChar(sql.MAX), aiText)
        .input('correction', sql.NVarChar(sql.MAX), correction)
        .input('feedback', sql.NVarChar(sql.MAX), feedback)
        .query(`
          INSERT INTO Messages (
            ConversationId,
            Role,
            Content,
            Correction,
            Feedback
          )
          VALUES (
            @conversationId,
            'assistant',
            @content,
            @correction,
            @feedback
          );
        `);

      // Actualización de la conversación
      // Después de insertar ambos mensajes, actualiza la fecha de modificación
      await new sql.Request(transaction)
        .input('conversationId', sql.UniqueIdentifier, conversationId)
        .query(`
          UPDATE Conversations
          SET UpdatedAt = SYSUTCDATETIME()
          WHERE Id = @conversationId;
        `);

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },
};