import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { authDao } from "../daos/auth.dao.js";
import { walletDao } from "../daos/wallet.dao.js";
import { ApiError } from "../utils/ApiError.js";

const BCRYPT_ROUNDS = 12;
const DAILY_LOGIN_COINS = 10;

class AuthService {
  signAccessToken(userId, role) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error("Missing JWT_SECRET environment variable");
    }

    return jwt.sign(
      { sub: userId, role },
      secret,
      { expiresIn: process.env.JWT_EXPIRES_IN || "30d" }
    );
  }

  formatUser(user, walletBalanceOverride) {
    return {
      id: user.Id,
      fullName: user.FullName,
      email: user.Email,
      role: user.RoleName || "user",
      walletBalance: walletBalanceOverride ?? user.WalletBalance ?? 0,
      createdAt: user.CreatedAt
    };
  }

  async signup({ fullName, email, password }) {
    const existing = await authDao.findByEmailForLogin(email);
    if (existing) {
      throw new ApiError(409, "Email already registered");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    let createdUser;
    try {
      createdUser = await authDao.createUser({ fullName, email, passwordHash });
    } catch (error) {
      if (error.number === 2601 || error.number === 2627) {
        throw new ApiError(409, "Email already registered");
      }
      throw error;
    }

    const user = this.formatUser(createdUser, 0);
    const accessToken = this.signAccessToken(user.id, user.role);

    return { user, accessToken };
  }

  async login({ email, password }) {
    const record = await authDao.findByEmailForLogin(email);
    if (!record || record.IsActive !== 1) {
      throw new ApiError(401, "Invalid email or password");
    }

    const isValid = await bcrypt.compare(password, record.PasswordHash);
    if (!isValid) {
      throw new ApiError(401, "Invalid email or password");
    }

    const reward = await walletDao.claimDailyLoginReward(record.Id, DAILY_LOGIN_COINS);
    const user = this.formatUser(record, reward.balance);
    const accessToken = this.signAccessToken(user.id, user.role);

    return {
      user,
      accessToken,
      dailyReward: {
        awarded: reward.rewardAwarded,
        coinsEarned: reward.coinsEarned
      }
    };
  }

  async getProfile(userId) {
    const record = await authDao.findProfileById(userId);
    if (!record) {
      throw new ApiError(404, "User not found");
    }

    return this.formatUser(record);
  }
}

export const authService = new AuthService();
