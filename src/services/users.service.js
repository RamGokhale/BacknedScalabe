import os from "os";
import { usersDao } from "../daos/users.dao.js";
import { ApiError } from "../utils/ApiError.js";

const TX_TYPE_MAP = {
  1: "CREDIT",
  2: "DEBIT"
};

const getNodeMeta = () => ({
  hostname: os.hostname(),
  port: String(process.env.PORT || 5000),
  processId: process.pid
});

const formatUserRow = (row) => ({
  id: row.Id,
  fullName: row.FullName,
  email: row.Email,
  role: row.RoleName || "user",
  isActive: row.IsActive === 1,
  walletBalance: row.WalletBalance ?? 0,
  createdAt: row.CreatedAt
});

class UsersService {
  async getScaleStats() {
    const stats = await usersDao.getScaleStats();
    return {
      ...stats,
      node: getNodeMeta()
    };
  }

  async listUsers({ limit, cursor, search }) {
    const data = await usersDao.listUsers({ limit, cursor, search });
    return {
      users: data.items.map(formatUserRow),
      hasMore: data.hasMore,
      nextCursor: data.nextCursor,
      dbQueryMs: data.dbQueryMs,
      node: getNodeMeta()
    };
  }

  async getUserDetail(userId) {
    const data = await usersDao.getUserDetail(userId);
    if (!data.user) {
      throw new ApiError(404, "User not found");
    }

    return {
      user: {
        ...formatUserRow(data.user),
        walletUpdatedAt: data.user.WalletUpdatedAt || null
      },
      transactions: data.transactions.map((tx) => ({
        id: Number(tx.Id),
        type: TX_TYPE_MAP[tx.Type] || "CREDIT",
        amount: tx.Amount,
        balanceAfter: tx.BalanceAfter,
        reason: tx.Reason,
        rewardDate: tx.RewardDate,
        createdAt: tx.CreatedAt
      })),
      dbQueryMs: data.dbQueryMs,
      node: getNodeMeta()
    };
  }
}

export const usersService = new UsersService();
