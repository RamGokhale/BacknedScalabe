import "dotenv/config";
import sql from "mssql";

const dbName = process.env.DB_NAME || "scalable_db";

if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
  throw new Error("Invalid DB_NAME format");
}

const pool = await new sql.ConnectionPool({
  server: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 1433,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: "master",
  options: {
    encrypt: process.env.DB_ENCRYPT !== "false",
    trustServerCertificate: process.env.DB_TRUST_CERT !== "false"
  }
}).connect();

await pool.request().query(`IF DB_ID('${dbName}') IS NULL CREATE DATABASE [${dbName}];`);
console.log(`Database '${dbName}' is ready`);
await pool.close();
