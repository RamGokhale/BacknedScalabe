import { WALLET } from "../config/constants.js";
import { userRepository as defaultUserRepository } from "../repositories/user.repository.js";
import { walletRepository as defaultWalletRepository } from "../repositories/wallet.repository.js";
import { AppError } from "../utils/AppError.js";
import { getNodeInfo } from "../utils/nodeInfo.js";
import { toTransactionDto } from "./wallet.service.js";

const NUMERIC_ONLY = /^\d+$/;

const toUserListItemDto = (row) => ({
  id: row.Id,
  fullName: row.FullName,
  email: row.Email,
  role: row.RoleName || "user",
  isActive: row.IsActive === 1,
  walletBalance: row.WalletBalance ?? 0,
  createdAt: row.CreatedAt
});

const toCounts = (countRows) => {
  const counts = { Users: 0, Wallets: 0, WalletTransactions: 0 };
  for (const row of countRows) {
    counts[row.tableName] = Number(row.totalRows) || 0;
  }
  return counts;
};

export class UsersService {
  constructor({ userRepo = defaultUserRepository, walletRepo = defaultWalletRepository } = {}) {
    this.userRepo = userRepo;
    this.walletRepo = walletRepo;
  }

  async getScaleStats() {
    const { countRows, totalCoins, dbQueryMs } = await this.userRepo.getScaleStats();
    const counts = toCounts(countRows);

    return {
      totalUsers: counts.Users,
      totalWallets: counts.Wallets,
      totalTransactions: counts.WalletTransactions,
      totalCoins,
      dbQueryMs,
      node: getNodeInfo()
    };
  }

  // Fetches limit + 1 rows so we know if another page exists without running a COUNT query.
  async listUsers({ limit, cursor, search }) {
    const { rows, dbQueryMs } =
      search && NUMERIC_ONLY.test(search)
        ? await this.userRepo.findListItemById(Number(search))
        : await this.userRepo.listPage({ limit: limit + 1, cursor, emailPrefix: search });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;

    return {
      users: pageRows.map(toUserListItemDto),
      hasMore,
      nextCursor: hasMore ? pageRows[pageRows.length - 1].Id : null,
      dbQueryMs,
      node: getNodeInfo()
    };
  }

  async getUserDetail(userId) {
    const startedAt = performance.now();
    const [{ rows }, transactions] = await Promise.all([
      this.userRepo.findListItemById(userId),
      this.walletRepo.getTransactions(userId, WALLET.INSPECTOR_HISTORY_LIMIT)
    ]);

    if (!rows.length) {
      throw AppError.notFound("User not found");
    }

    return {
      user: toUserListItemDto(rows[0]),
      transactions: transactions.map(toTransactionDto),
      dbQueryMs: Math.round((performance.now() - startedAt) * 100) / 100,
      node: getNodeInfo()
    };
  }
}

export const usersService = new UsersService();
