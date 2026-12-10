import { WALLET } from "../config/constants.js";
import { walletRepository as defaultWalletRepository } from "../repositories/wallet.repository.js";

// Returns UTC date string "YYYY-MM-DD" so all servers share the same daily boundary.
export const getUtcDateKey = (now = new Date()) => now.toISOString().slice(0, 10);

export const toTransactionDto = (row) => ({
  id: Number(row.Id),
  type: WALLET.TX_TYPE_LABELS[row.Type] || "CREDIT",
  amount: row.Amount,
  balanceAfter: row.BalanceAfter,
  reason: row.Reason,
  rewardDate: row.RewardDate,
  createdAt: row.CreatedAt
});

export class WalletService {
  constructor(walletRepo = defaultWalletRepository, now = () => new Date()) {
    this.walletRepo = walletRepo;
    this.now = now;
  }

  async claimDailyReward(userId) {
    const newBalance = await this.walletRepo.claimDailyReward({
      userId,
      amount: WALLET.DAILY_LOGIN_COINS,
      rewardDate: getUtcDateKey(this.now())
    });

    if (newBalance === null) {
      const wallet = await this.walletRepo.getBalance(userId);
      return { balance: wallet.Balance, awarded: false, coinsEarned: 0 };
    }

    return { balance: newBalance, awarded: true, coinsEarned: WALLET.DAILY_LOGIN_COINS };
  }

  async getWalletOverview(userId) {
    const [wallet, rows] = await Promise.all([
      this.walletRepo.getBalance(userId),
      this.walletRepo.getTransactions(userId, WALLET.HISTORY_LIMIT)
    ]);

    return {
      balance: wallet.Balance,
      updatedAt: wallet.UpdatedAt,
      transactions: rows.map(toTransactionDto)
    };
  }
}

export const walletService = new WalletService();
