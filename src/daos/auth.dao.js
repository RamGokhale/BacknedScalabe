import { baseDao } from "./base.dao.js";

class AuthDao {
  async findByEmailForLogin(email) {
    const query = `
      SELECT u.Id, u.FullName, u.Email, u.PasswordHash, u.RoleId, r.Name AS RoleName, u.IsActive
      FROM dbo.Users u
      LEFT JOIN dbo.Roles r ON r.Id = u.RoleId
      WHERE u.Email = ?
    `;
    const result = await baseDao.query(query, [email]);
    return result.recordset[0] || null;
  }

  async findProfileById(id) {
    const query = `
      SELECT u.Id, u.FullName, u.Email, r.Name AS RoleName, u.CreatedAt, ISNULL(w.Balance, 0) AS WalletBalance
      FROM dbo.Users u
      LEFT JOIN dbo.Roles r ON r.Id = u.RoleId
      LEFT JOIN dbo.Wallets w ON w.UserId = u.Id
      WHERE u.Id = ? AND u.IsActive = 1
    `;
    const result = await baseDao.query(query, [id]);
    return result.recordset[0] || null;
  }

  async createUser({ fullName, email, passwordHash }) {
    const insertUserQuery = `
      INSERT INTO dbo.Users (FullName, Email, PasswordHash)
      OUTPUT INSERTED.Id, INSERTED.FullName, INSERTED.Email, INSERTED.RoleId, INSERTED.CreatedAt
      VALUES (?, ?, ?)
    `;
    const userResult = await baseDao.query(insertUserQuery, [
      fullName,
      email,
      passwordHash
    ]);

    const user = userResult.recordset[0];

    const insertWalletQuery = `
      INSERT INTO dbo.Wallets (UserId, Balance)
      VALUES (?, 0)
    `;
    await baseDao.query(insertWalletQuery, [user.Id]);

    return { ...user, WalletBalance: 0 };
  }
}

export const authDao = new AuthDao();
