import { getPool } from "../config/db.js";

export class BaseDao {
  #bindParams(request, params) {
    for (const [key, value] of Object.entries(params)) {
      if (value && typeof value === "object" && "type" in value && "value" in value) {
        request.input(key, value.type, value.value);
      } else {
        request.input(key, value);
      }
    }
    return request;
  }

  async query(queryText, params = {}) {
    const pool = await getPool();
    const request = this.#bindParams(pool.request(), params);
    return request.query(queryText);
  }

  async executeProcedure(procedureName, params = {}) {
    const pool = await getPool();
    const request = this.#bindParams(pool.request(), params);
    return request.execute(procedureName);
  }
}

export const baseDao = new BaseDao();
