import { getDbPool, sql } from '../infrastructure/database/sqlServer.js';

export const userRepository = {
  
  async findByEmail(email) {
    const pool = await getDbPool();

    const result = await pool.request()
      .input('email', sql.NVarChar(255), email)
      .query(`
        SELECT Id, Email, PasswordHash, DisplayName, IsActive
        FROM Users
        WHERE Email = @email;
      `);

    return result.recordset[0] || null;
  },

  async create({ email, passwordHash, displayName }) {
    const pool = await getDbPool();

    const result = await pool.request()
      .input('email', sql.NVarChar(255), email)
      .input('passwordHash', sql.NVarChar(255), passwordHash)
      .input('displayName', sql.NVarChar(100), displayName || null)
      .query(`
        INSERT INTO Users (Email, PasswordHash, DisplayName)
        OUTPUT INSERTED.Id, INSERTED.Email, INSERTED.DisplayName
        VALUES (@email, @passwordHash, @displayName);
      `);

    return result.recordset[0];
  },
};