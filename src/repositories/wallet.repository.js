import { BaseRepository } from "./base.repository.js";
import { DB, WALLET } from "../config/constants.js";

const isDuplicateKeyError = (error) => DB.DUPLICATE_KEY_ERRORS.includes(error?.number);

export class WalletRepository extends BaseRepository {
  async getBalance(userId) {
    const result = await this.query(
      "SELECT Balance, UpdatedAt FROM dbo.Wallets WHERE UserId = ?",
      [userId]
    );
    return result.recordset[0] || { Balance: 0, UpdatedAt: null };
  }

  async getTransactions(userId, limit) {
    const result = await this.query(
      `SELECT TOP (?) Id, Type, Amount, BalanceAfter, Reason, RewardDate, CreatedAt
       FROM dbo.WalletTransactions
       WHERE UserId = ?
       ORDER BY Id DESC`,
      [limit, userId]
    );
    return result.recordset;
  }

  // Credits daily reward and writes ledger atomically; returns null if already claimed today.
  async claimDailyReward({ userId, amount, rewardDate }) {
    try {
      const result = await this.query(
        `SET XACT_ABORT ON;
         BEGIN TRANSACTION;
           DECLARE @NewBalance TABLE (Balance INT);
           UPDATE dbo.Wallets
           SET Balance = Balance + ?, UpdatedAt = SYSUTCDATETIME()
           OUTPUT INSERTED.Balance INTO @NewBalance
           WHERE UserId = ?;
           INSERT INTO dbo.WalletTransactions (UserId, Type, Amount, BalanceAfter, Reason, RewardDate)
           SELECT ?, ?, ?, Balance, ?, ? FROM @NewBalance;
         COMMIT TRANSACTION;
         SELECT Balance FROM @NewBalance;`,
        [amount, userId, userId, WALLET.TX_TYPE_CREDIT, amount, WALLET.DAILY_REWARD_REASON, rewardDate]
      );
      return result.recordset[0]?.Balance ?? null;
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return null;
      }
      throw error;
    }
  }
}

export const walletRepository = new WalletRepository();
