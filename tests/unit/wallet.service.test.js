import { WalletService, getUtcDateKey } from "../../src/services/wallet.service.js";

const FIXED_NOW = new Date("2026-12-10T23:30:00.000Z");

describe("getUtcDateKey", () => {
  test("formats UTC date as YYYY-MM-DD", () => {
    expect(getUtcDateKey(FIXED_NOW)).toBe("2026-12-10");
  });
});

describe("WalletService.claimDailyReward", () => {
  test("awards coins on first login of the day", async () => {
    let receivedArgs;
    const walletRepo = {
      claimDailyReward: async (args) => {
        receivedArgs = args;
        return 110;
      }
    };
    const service = new WalletService(walletRepo, () => FIXED_NOW);

    const result = await service.claimDailyReward(5);

    expect(result).toEqual({ balance: 110, awarded: true, coinsEarned: 10 });
    expect(receivedArgs).toEqual({ userId: 5, amount: 10, rewardDate: "2026-12-10" });
  });

  test("does not award twice on the same UTC day", async () => {
    const walletRepo = {
      claimDailyReward: async () => null,
      getBalance: async () => ({ Balance: 100 })
    };
    const service = new WalletService(walletRepo, () => FIXED_NOW);

    const result = await service.claimDailyReward(5);

    expect(result).toEqual({ balance: 100, awarded: false, coinsEarned: 0 });
  });
});

describe("WalletService.getWalletOverview", () => {
  test("maps DB rows to transaction DTOs", async () => {
    const walletRepo = {
      getBalance: async () => ({ Balance: 20, UpdatedAt: "2026-12-10" }),
      getTransactions: async () => [
        {
          Id: "9",
          Type: 1,
          Amount: 10,
          BalanceAfter: 20,
          Reason: "DAILY_LOGIN_REWARD",
          RewardDate: null,
          CreatedAt: "2026-12-10T10:00:00Z"
        }
      ]
    };
    const service = new WalletService(walletRepo);

    const result = await service.getWalletOverview(5);

    expect(result.balance).toBe(20);
    expect(result.transactions[0]).toMatchObject({ id: 9, type: "CREDIT", amount: 10 });
  });
});
