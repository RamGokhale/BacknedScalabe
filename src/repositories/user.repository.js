import { BaseRepository } from "./base.repository.js";

const LIST_COLUMNS = `
  u.Id, u.FullName, u.Email, r.Name AS RoleName, u.IsActive, u.CreatedAt,
  ISNULL(w.Balance, 0) AS WalletBalance
`;

const LIST_FROM = `
  FROM dbo.Users u
  LEFT JOIN dbo.Roles r ON r.Id = u.RoleId
  LEFT JOIN dbo.Wallets w ON w.UserId = u.Id
`;

export class UserRepository extends BaseRepository {
  async findByEmailForLogin(email) {
    const result = await this.query(
      `SELECT u.Id, u.FullName, u.Email, u.PasswordHash, u.IsActive, r.Name AS RoleName
       FROM dbo.Users u
       LEFT JOIN dbo.Roles r ON r.Id = u.RoleId
       WHERE u.Email = ?`,
      [email]
    );
    return result.recordset[0] || null;
  }

  async findProfileById(userId) {
    const result = await this.query(
      `SELECT ${LIST_COLUMNS} ${LIST_FROM} WHERE u.Id = ? AND u.IsActive = 1`,
      [userId]
    );
    return result.recordset[0] || null;
  }

  // Creates user and initial zero-balance wallet atomically.
  async createWithWallet({ fullName, email, passwordHash }) {
    const result = await this.query(
      `SET XACT_ABORT ON;
       BEGIN TRANSACTION;
         DECLARE @Created TABLE (Id INT, FullName NVARCHAR(100), Email VARCHAR(254), CreatedAt DATETIME2(0));
         INSERT INTO dbo.Users (FullName, Email, PasswordHash)
         OUTPUT INSERTED.Id, INSERTED.FullName, INSERTED.Email, INSERTED.CreatedAt INTO @Created
         VALUES (?, ?, ?);
         INSERT INTO dbo.Wallets (UserId, Balance) SELECT Id, 0 FROM @Created;
       COMMIT TRANSACTION;
       SELECT Id, FullName, Email, CreatedAt, 'user' AS RoleName, 0 AS WalletBalance FROM @Created;`,
      [fullName, email, passwordHash]
    );
    return result.recordset[0];
  }

  // Uses sys.partitions catalog metadata for instant row counts instead of scanning 1M+ rows.
  async getScaleStats() {
    const { result, dbQueryMs } = await this.timedQuery(
      `SELECT t.name AS tableName, SUM(p.rows) AS totalRows
       FROM sys.tables t
       INNER JOIN sys.partitions p ON t.object_id = p.object_id
       WHERE p.index_id IN (0, 1) AND t.name IN ('Users', 'Wallets', 'WalletTransactions')
       GROUP BY t.name;
       SELECT ISNULL(SUM(CAST(Balance AS BIGINT)), 0) AS totalCoins FROM dbo.Wallets;`
    );
    const [countRows, coinRows] = result.recordsets;
    return { countRows, totalCoins: Number(coinRows[0]?.totalCoins || 0), dbQueryMs };
  }

  async findListItemById(userId) {
    const { result, dbQueryMs } = await this.timedQuery(
      `SELECT ${LIST_COLUMNS} ${LIST_FROM} WHERE u.Id = ?`,
      [userId]
    );
    return { rows: result.recordset, dbQueryMs };
  }

  // Keyset pagination stays O(log N) on page 1 and page 50,000 by seeking Id < cursor.
  async listPage({ limit, cursor, emailPrefix }) {
    const conditions = [];
    const params = [limit];

    if (emailPrefix) {
      conditions.push("u.Email LIKE ?");
      params.push(`${emailPrefix}%`);
    }
    if (cursor) {
      conditions.push("u.Id < ?");
      params.push(cursor);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const { result, dbQueryMs } = await this.timedQuery(
      `SELECT TOP (?) ${LIST_COLUMNS} ${LIST_FROM} ${where} ORDER BY u.Id DESC`,
      params
    );
    return { rows: result.recordset, dbQueryMs };
  }
}

export const userRepository = new UserRepository();
