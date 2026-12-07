import { baseDao } from "./base.dao.js";

const USER_LIST_COLUMNS = `
  u.Id, u.FullName, u.Email, r.Name AS RoleName, u.IsActive, u.CreatedAt,
  ISNULL(w.Balance, 0) AS WalletBalance
`;

class UsersDao {
  async getScaleStats() {
    const startMs = performance.now();

    const [countsResult, coinsResult] = await Promise.all([
      baseDao.query(`
        SELECT t.name AS tableName, SUM(p.rows) AS totalRows
        FROM sys.tables t
        INNER JOIN sys.partitions p ON t.object_id = p.object_id
        WHERE p.index_id IN (0, 1)
          AND t.name IN ('Users', 'Wallets', 'WalletTransactions')
        GROUP BY t.name
      `),
      baseDao.query(`
        SELECT ISNULL(SUM(CAST(Balance AS BIGINT)), 0) AS totalCoins
        FROM dbo.Wallets
      `)
    ]);

    const dbQueryMs = Math.round((performance.now() - startMs) * 100) / 100;
    const counts = { Users: 0, Wallets: 0, WalletTransactions: 0 };

    for (const row of countsResult.recordset) {
      counts[row.tableName] = Number(row.totalRows) || 0;
    }

    return {
      totalUsers: counts.Users,
      totalWallets: counts.Wallets,
      totalTransactions: counts.WalletTransactions,
      totalCoins: Number(coinsResult.recordset[0]?.totalCoins || 0),
      dbQueryMs
    };
  }

  async listUsers({ limit, cursor, search }) {
    const startMs = performance.now();
    const fetchLimit = limit + 1;
    let result;

    if (search && /^\d+$/.test(search)) {
      result = await baseDao.query(
        `
          SELECT ${USER_LIST_COLUMNS}
          FROM dbo.Users u
          LEFT JOIN dbo.Roles r ON r.Id = u.RoleId
          LEFT JOIN dbo.Wallets w ON w.UserId = u.Id
          WHERE u.Id = ?
        `,
        [Number(search)]
      );
    } else {
      const conditions = [];
      const params = [fetchLimit];

      if (search) {
        conditions.push("u.Email LIKE ?");
        params.push(`${search}%`);
      }

      if (cursor) {
        conditions.push("u.Id < ?");
        params.push(cursor);
      }

      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      result = await baseDao.query(
        `
          SELECT TOP (?) ${USER_LIST_COLUMNS}
          FROM dbo.Users u
          LEFT JOIN dbo.Roles r ON r.Id = u.RoleId
          LEFT JOIN dbo.Wallets w ON w.UserId = u.Id
          ${whereSql}
          ORDER BY u.Id DESC
        `,
        params
      );
    }

    const dbQueryMs = Math.round((performance.now() - startMs) * 100) / 100;
    const rows = result.recordset || [];
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? items[items.length - 1].Id : null;

    return { items, hasMore, nextCursor, dbQueryMs };
  }

  async getUserDetail(userId) {
    const startMs = performance.now();

    const [userResult, txResult] = await Promise.all([
      baseDao.query(
        `
          SELECT ${USER_LIST_COLUMNS}, w.UpdatedAt AS WalletUpdatedAt
          FROM dbo.Users u
          LEFT JOIN dbo.Roles r ON r.Id = u.RoleId
          LEFT JOIN dbo.Wallets w ON w.UserId = u.Id
          WHERE u.Id = ?
        `,
        [userId]
      ),
      baseDao.query(
        `
          SELECT TOP 25 Id, Type, Amount, BalanceAfter, Reason, RewardDate, CreatedAt
          FROM dbo.WalletTransactions
          WHERE UserId = ?
          ORDER BY Id DESC
        `,
        [userId]
      )
    ]);

    const dbQueryMs = Math.round((performance.now() - startMs) * 100) / 100;

    return {
      user: userResult.recordset[0] || null,
      transactions: txResult.recordset || [],
      dbQueryMs
    };
  }
}

export const usersDao = new UsersDao();
