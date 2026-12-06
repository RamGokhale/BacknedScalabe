import { getPool } from "../config/db.js";

const prepareQuery = (queryText, params) => {
  if (!Array.isArray(params)) {
    return { text: queryText, boundParams: params };
  }

  let index = 0;
  const boundParams = {};
  const text = queryText.replace(/\?/g, () => {
    const key = `p${index}`;
    boundParams[key] = params[index];
    index += 1;
    return `@${key}`;
  });

  if (index !== params.length) {
    throw new Error(`Query parameter count mismatch: expected ${index}, got ${params.length}`);
  }

  return { text, boundParams };
};

const bindParams = (request, boundParams) => {
  for (const [key, value] of Object.entries(boundParams)) {
    request.input(key, value);
  }
  return request;
};

export class BaseDao {
  async query(queryText, params = []) {
    const { text, boundParams } = prepareQuery(queryText, params);
    const pool = await getPool();
    const request = bindParams(pool.request(), boundParams);
    return request.query(text);
  }

  async executeProcedure(procedureName, params = {}) {
    const pool = await getPool();
    const request = bindParams(pool.request(), params);
    return request.execute(procedureName);
  }
}

export const baseDao = new BaseDao();
