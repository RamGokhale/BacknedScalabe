import bcrypt from "bcryptjs";
import { AuthService } from "../../src/services/auth.service.js";

const buildService = (overrides = {}) => {
  const userRepo = {
    findByEmailForLogin: async () => null,
    createWithWallet: async ({ fullName, email }) => ({
      Id: 7,
      FullName: fullName,
      Email: email,
      CreatedAt: "2026-01-01"
    }),
    findProfileById: async () => null,
    ...overrides.userRepo
  };

  const walletSvc = {
    claimDailyReward: async () => ({ balance: 10, awarded: true, coinsEarned: 10 }),
    ...overrides.walletSvc
  };

  return new AuthService({
    userRepo,
    walletSvc,
    jwtSecret: process.env.JWT_SECRET
  });
};

describe("AuthService.signup", () => {
  test("creates user, hashes password, and returns JWT", async () => {
    const service = buildService();
    const result = await service.signup({
      fullName: "Ram",
      email: "ram@test.local",
      password: "Password123"
    });

    expect(result.user).toMatchObject({ id: 7, email: "ram@test.local", walletBalance: 0 });
    expect(result.accessToken).toEqual(expect.any(String));
    expect(result.user).not.toHaveProperty("passwordHash");
  });

  test("rejects duplicate email with 409", async () => {
    const service = buildService({
      userRepo: { findByEmailForLogin: async () => ({ Id: 1 }) }
    });

    await expect(
      service.signup({ fullName: "Ram", email: "ram@test.local", password: "Password123" })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  test("maps concurrent SQL unique-key race (2627) to 409 instead of 500", async () => {
    const duplicateErr = Object.assign(new Error("Violation of UNIQUE KEY"), { number: 2627 });
    const service = buildService({
      userRepo: {
        createWithWallet: async () => {
          throw duplicateErr;
        }
      }
    });

    await expect(
      service.signup({ fullName: "Ram", email: "ram@test.local", password: "Password123" })
    ).rejects.toMatchObject({ statusCode: 409 });
  });
});

describe("AuthService.login", () => {
  const passwordHash = bcrypt.hashSync("Password123", 4);
  const activeUser = {
    Id: 3,
    FullName: "Test",
    Email: "t@test.local",
    PasswordHash: passwordHash,
    IsActive: 1
  };

  test("claims daily reward and returns token on valid login", async () => {
    const service = buildService({
      userRepo: { findByEmailForLogin: async () => activeUser }
    });

    const result = await service.login({ email: "t@test.local", password: "Password123" });

    expect(result.user.walletBalance).toBe(10);
    expect(result.dailyReward).toEqual({ awarded: true, coinsEarned: 10 });
  });

  test("rejects wrong password with 401", async () => {
    const service = buildService({
      userRepo: { findByEmailForLogin: async () => activeUser }
    });

    await expect(service.login({ email: "t@test.local", password: "wrong" })).rejects.toMatchObject({
      statusCode: 401
    });
  });

  test("rejects inactive user with 401", async () => {
    const service = buildService({
      userRepo: { findByEmailForLogin: async () => ({ ...activeUser, IsActive: 0 }) }
    });

    await expect(
      service.login({ email: "t@test.local", password: "Password123" })
    ).rejects.toMatchObject({ statusCode: 401 });
  });
});
