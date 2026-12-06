import { baseDao } from "./base.dao.js";

const getTodayUtcDate = () => {
  return new Date().toISOString().slice(0, 10);
};

class WalletDao {
  async getBalance(userId) {
    const query = `
      SELECT Balance, UpdatedAt
      FROM dbo.Wallets
      WHERE UserId = ?
    `;
    const result = await baseDao.query(query, [userId]);
    return result.recordset[0] || { Balance: 0, UpdatedAt: null };
  }

  async claimDailyLoginReward(userId, amount = 10) {
    const today = getTodayUtcDate();

    const checkQuery = `
      SELECT Id
      FROM dbo.WalletTransactions
      WHERE UserId = ? AND Reason = 'DAILY_LOGIN_REWARD' AND RewardDate = ?
    `;
    const existing = await baseDao.query(checkQuery, [userId, today]);

    if (existing.recordset.length > 0) {
      const wallet = await this.getBalance(userId);
      return {
        balance: wallet.Balance,
        rewardAwarded: false,
        coinsEarned: 0
      };
    }

    const wallet = await this.getBalance(userId);
    const newBalance = wallet.Balance + amount;

    const insertTxQuery = `
      INSERT INTO dbo.WalletTransactions (UserId, Type, Amount, BalanceAfter, Reason, RewardDate)
      VALUES (?, 1, ?, ?, 'DAILY_LOGIN_REWARD', ?)
    `;

    try {
      await baseDao.query(insertTxQuery, [userId, amount, newBalance, today]);
    } catch (error) {
      if (error.number === 2601 || error.number === 2627) {
        const currentWallet = await this.getBalance(userId);
        return {
          balance: currentWallet.Balance,
          rewardAwarded: false,
          coinsEarned: 0
        };
      }
      throw error;
    }

    const updateWalletQuery = `
      UPDATE dbo.Wallets
      SET Balance = Balance + ?, UpdatedAt = SYSUTCDATETIME()
      OUTPUT INSERTED.Balance
      WHERE UserId = ?
    `;
    const updated = await baseDao.query(updateWalletQuery, [amount, userId]);

    let finalBalance = updated.recordset[0]?.Balance;
    if (finalBalance === undefined) {
      const createWalletQuery = `
        INSERT INTO dbo.Wallets (UserId, Balance)
        VALUES (?, ?)
      `;
      await baseDao.query(createWalletQuery, [userId, amount]);
      finalBalance = amount;
    }

    return {
      balance: finalBalance,
      rewardAwarded: true,
      coinsEarned: amount
    };
  }

  async getTransactions(userId) {
    const query = `
      SELECT TOP 50 Id, Type, Amount, BalanceAfter, Reason, RewardDate, CreatedAt
      FROM dbo.WalletTransactions
      WHERE UserId = ?
      ORDER BY Id DESC
    `;
    const result = await baseDao.query(query, [userId]);
    return result.recordset || [];
  }
}

export const walletDao = new WalletDao();
