import { getPool } from "../config/db.js";

// Converts "?" placeholders into @p0, @p1 parameters to prevent SQL injection.
export const toNamedParams = (queryText, params = []) => {
  let index = 0;
  const named = {};
  const text = queryText.replace(/\?/g, () => {
    const key = `p${index}`;
    named[key] = params[index];
    index += 1;
    return `@${key}`;
  });

  if (index !== params.length) {
    throw new Error(`Query parameter count mismatch: expected ${index}, got ${params.length}`);
  }

  return { text, named };
};

export class BaseRepository {
  constructor(poolProvider = getPool) {
    this.poolProvider = poolProvider;
  }

  async query(queryText, params = []) {
    const { text, named } = toNamedParams(queryText, params);
    const pool = await this.poolProvider();
    const request = pool.request();
    for (const [key, value] of Object.entries(named)) {
      request.input(key, value);
    }
    return request.query(text);
  }

  // Runs a query and records execution latency in milliseconds for scale telemetry.
  async timedQuery(queryText, params = []) {
    const startedAt = performance.now();
    const result = await this.query(queryText, params);
    const dbQueryMs = Math.round((performance.now() - startedAt) * 100) / 100;
    return { result, dbQueryMs };
  }

  async ping() {
    const result = await this.query(
      "SELECT 1 AS connected, @@SERVERNAME AS dbServer, DB_NAME() AS dbName, GETUTCDATE() AS dbTime"
    );
    return result.recordset[0];
  }
}

export const baseRepository = new BaseRepository();
