import { UsersService } from "../../src/services/users.service.js";

const makeRows = (ids) =>
  ids.map((id) => ({
    Id: id,
    FullName: `U${id}`,
    Email: `u${id}@x`,
    IsActive: 1,
    WalletBalance: 5
  }));

describe("UsersService.listUsers", () => {
  test("returns hasMore and nextCursor when an extra row exists", async () => {
    let receivedArgs;
    const userRepo = {
      listPage: async (args) => {
        receivedArgs = args;
        return { rows: makeRows([10, 9, 8]), dbQueryMs: 2 };
      }
    };
    const service = new UsersService({ userRepo });

    const result = await service.listUsers({ limit: 2 });

    expect(receivedArgs.limit).toBe(3);
    expect(result.users.map((user) => user.id)).toEqual([10, 9]);
    expect(result.hasMore).toBe(true);
    expect(result.nextCursor).toBe(9);
  });

  test("uses exact id lookup when search is numeric", async () => {
    let lookedUpId;
    const userRepo = {
      findListItemById: async (id) => {
        lookedUpId = id;
        return { rows: makeRows([500000]), dbQueryMs: 1 };
      }
    };
    const service = new UsersService({ userRepo });

    const result = await service.listUsers({ limit: 20, search: "500000" });

    expect(lookedUpId).toBe(500000);
    expect(result.hasMore).toBe(false);
  });
});

describe("UsersService.getScaleStats", () => {
  test("maps metadata rows into named totals", async () => {
    const userRepo = {
      getScaleStats: async () => ({
        countRows: [
          { tableName: "Users", totalRows: 1000003 },
          { tableName: "WalletTransactions", totalRows: 980002 }
        ],
        totalCoins: 245000020,
        dbQueryMs: 5
      })
    };
    const service = new UsersService({ userRepo });

    const result = await service.getScaleStats();

    expect(result).toMatchObject({ totalUsers: 1000003, totalWallets: 0, totalTransactions: 980002 });
    expect(result.node).toHaveProperty("hostname");
  });
});

describe("UsersService.getUserDetail", () => {
  test("throws 404 when user does not exist", async () => {
    const service = new UsersService({
      userRepo: { findListItemById: async () => ({ rows: [], dbQueryMs: 1 }) },
      walletRepo: { getTransactions: async () => [] }
    });

    await expect(service.getUserDetail(99)).rejects.toMatchObject({ statusCode: 404 });
  });
});
