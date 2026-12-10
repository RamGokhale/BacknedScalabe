import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AUTH, BCRYPT_ROUNDS, DB } from "../config/constants.js";
import { env } from "../config/env.js";
import { userRepository as defaultUserRepository } from "../repositories/user.repository.js";
import { AppError } from "../utils/AppError.js";
import { walletService as defaultWalletService } from "./wallet.service.js";

// Shapes a DB user row into a safe public object without PasswordHash.
export const toUserDto = (row, walletBalanceOverride) => ({
  id: row.Id,
  fullName: row.FullName,
  email: row.Email,
  role: row.RoleName || "user",
  walletBalance: walletBalanceOverride ?? row.WalletBalance ?? 0,
  createdAt: row.CreatedAt
});

export class AuthService {
  constructor({
    userRepo = defaultUserRepository,
    walletSvc = defaultWalletService,
    jwtSecret = env.JWT_SECRET
  } = {}) {
    this.userRepo = userRepo;
    this.walletSvc = walletSvc;
    this.jwtSecret = jwtSecret;
  }

  signAccessToken(user) {
    return jwt.sign({ sub: user.id, role: user.role }, this.jwtSecret, {
      expiresIn: `${AUTH.TOKEN_TTL_DAYS}d`
    });
  }

  async signup({ fullName, email, password }) {
    const existing = await this.userRepo.findByEmailForLogin(email);
    if (existing) {
      throw AppError.conflict("Email already registered");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    let created;
    try {
      created = await this.userRepo.createWithWallet({ fullName, email, passwordHash });
    } catch (error) {
      if (DB.DUPLICATE_KEY_ERRORS.includes(error?.number)) {
        throw AppError.conflict("Email already registered");
      }
      throw error;
    }

    const user = toUserDto(created, 0);

    return { user, accessToken: this.signAccessToken(user) };
  }

  async login({ email, password }) {
    const record = await this.userRepo.findByEmailForLogin(email);
    const isValid = record?.IsActive === 1 && (await bcrypt.compare(password, record.PasswordHash));

    if (!isValid) {
      throw AppError.unauthorized("Invalid email or password");
    }

    const reward = await this.walletSvc.claimDailyReward(record.Id);
    const user = toUserDto(record, reward.balance);

    return {
      user,
      accessToken: this.signAccessToken(user),
      dailyReward: { awarded: reward.awarded, coinsEarned: reward.coinsEarned }
    };
  }

  async getProfile(userId) {
    const record = await this.userRepo.findProfileById(userId);
    if (!record) {
      throw AppError.notFound("User not found");
    }
    return toUserDto(record);
  }
}

export const authService = new AuthService();
