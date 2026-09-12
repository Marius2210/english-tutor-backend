import sql from 'mssql';
import { config } from '../../config/env.js';

let poolPromise;

export function getDbPool() {
  if (!poolPromise) {
    poolPromise = sql.connect({
      server: config.db.server,
      port: config.db.port,
      database: config.db.database,
      user: config.db.user,
      password: config.db.password,
      options: config.db.options,
    });
  }

  return poolPromise;
}

export { sql };