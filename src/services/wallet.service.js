import { walletDao } from "../daos/wallet.dao.js";

const TX_TYPE_MAP = {
  1: "CREDIT",
  2: "DEBIT"
};

class WalletService {
  async getWalletOverview(userId) {
    const [wallet, rows] = await Promise.all([
      walletDao.getBalance(userId),
      walletDao.getTransactions(userId)
    ]);

    const transactions = rows.map((row) => ({
      id: Number(row.Id),
      type: TX_TYPE_MAP[row.Type] || "CREDIT",
      amount: row.Amount,
      balanceAfter: row.BalanceAfter,
      reason: row.Reason,
      rewardDate: row.RewardDate,
      createdAt: row.CreatedAt
    }));

    return {
      balance: wallet.Balance,
      updatedAt: wallet.UpdatedAt,
      transactions
    };
  }
}

export const walletService = new WalletService();
