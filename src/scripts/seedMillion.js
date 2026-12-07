import "dotenv/config";
import bcrypt from "bcryptjs";
import sql from "mssql";

const TOTAL_TARGET = Number(process.argv[2] || process.env.SEED_TARGET || 1000000);
const BATCH_SIZE = Math.min(Math.max(Number(process.env.SEED_BATCH || 1000), 1), 10000);
const SEED_PASSWORD = process.env.SEED_PASSWORD || "Password123";

if (!Number.isInteger(TOTAL_TARGET) || TOTAL_TARGET < 1) {
  throw new Error("Target row count must be a positive integer");
}

const seedBatchSql = `
  DECLARE @Inserted TABLE (UserId INT NOT NULL);

  ;WITH E1(N) AS (
    SELECT 1 FROM (VALUES (1),(1),(1),(1),(1),(1),(1),(1),(1),(1)) t(N)
  ),
  E2(N) AS (
    SELECT 1 FROM E1 a, E1 b
  ),
  E4(N) AS (
    SELECT 1 FROM E2 a, E2 b
  ),
  Tally(N) AS (
    SELECT TOP (@BatchSize) ROW_NUMBER() OVER (ORDER BY (SELECT NULL))
    FROM E4
  )
  INSERT INTO dbo.Users (FullName, Email, PasswordHash, RoleId, IsActive, CreatedAt)
  OUTPUT INSERTED.Id INTO @Inserted (UserId)
  SELECT
    CONCAT(N'Scale User ', @StartSeq + N),
    CONCAT('user', @StartSeq + N, '_', @RunTag, '@scale.local'),
    @PasswordHash,
    1,
    1,
    DATEADD(SECOND, -((@StartSeq + N) % 2592000), SYSUTCDATETIME())
  FROM Tally;

  INSERT INTO dbo.Wallets (UserId, Balance)
  SELECT UserId, (UserId % 50) * 10
  FROM @Inserted;

  INSERT INTO dbo.WalletTransactions (UserId, Type, Amount, BalanceAfter, Reason, RewardDate)
  SELECT UserId, 1, (UserId % 50) * 10, (UserId % 50) * 10, 'SEED_BONUS', NULL
  FROM @Inserted
  WHERE (UserId % 50) > 0;
`;

const runSeed = async () => {
  if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_PASSWORD) {
    throw new Error("Missing required database environment variables: DB_HOST, DB_USER, DB_PASSWORD");
  }

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);
  const runTag = Date.now().toString(36);

  const pool = await new sql.ConnectionPool({
    server: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 1433,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "scalable_db",
    requestTimeout: 120000,
    pool: {
      max: 5,
      min: 1,
      idleTimeoutMillis: 30000
    },
    options: {
      encrypt: process.env.DB_ENCRYPT !== "false",
      trustServerCertificate: process.env.DB_TRUST_CERT !== "false"
    }
  }).connect();

  console.log(`Connected to RDS. Seeding ${TOTAL_TARGET.toLocaleString()} users in batches of ${BATCH_SIZE.toLocaleString()}...`);

  try {
    const startMs = Date.now();
    let inserted = 0;

    while (inserted < TOTAL_TARGET) {
      const currentBatch = Math.min(BATCH_SIZE, TOTAL_TARGET - inserted);
      const batchStart = Date.now();

      const request = pool.request();
      request.input("BatchSize", sql.Int, currentBatch);
      request.input("StartSeq", sql.Int, inserted);
      request.input("RunTag", sql.VarChar(20), runTag);
      request.input("PasswordHash", sql.Char(60), passwordHash);

      await request.query(seedBatchSql);

      inserted += currentBatch;
      const pct = ((inserted / TOTAL_TARGET) * 100).toFixed(1);
      const batchSec = ((Date.now() - batchStart) / 1000).toFixed(2);
      console.log(`Seeded ${inserted.toLocaleString()} / ${TOTAL_TARGET.toLocaleString()} (${pct}%) in ${batchSec}s`);
    }

    const totalSec = ((Date.now() - startMs) / 1000).toFixed(1);
    console.log(`Completed seeding ${inserted.toLocaleString()} users, wallets, and transactions in ${totalSec}s`);
  } finally {
    await pool.close();
  }
};

runSeed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
