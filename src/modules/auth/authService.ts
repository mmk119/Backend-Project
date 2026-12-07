import { authRepository } from "./authRepository";
import type { UserRow } from "./authRepository";
import { registerSchema, loginSchema } from "./authSchema";
import { parseInput } from "../../common/schemas";
import { HttpError } from "../../errors/HttpError";
import { hashPassword, verifyPassword } from "../../utils/password";
import { generateToken } from "../../utils/jwt";
import { refreshTokenService } from "./refreshTokenService";

interface LoginResult {
  user: UserRow;
  token: string;
  refreshToken: string;
  expiresAt: Date;
}

export const authService = {
  async register(input: unknown): Promise<UserRow> {
    const data = parseInput(registerSchema, input);

    const passwordHash = await hashPassword(data.password);

    return authRepository.create({
      email: data.email,
      passwordHash,
      role: data.role,
      doctorId: data.doctorId,
      nurseId: data.nurseId,
    });
  },

  async login(input: unknown): Promise<LoginResult> {
    const data = parseInput(loginSchema, input);

    const user = await authRepository.findByEmail(data.email);

    if (!user) {
      throw new HttpError(401, "Invalid email or password.");
    }

    const passwordMatches = await verifyPassword(
      data.password,
      user.passwordHash
    );

    if (!passwordMatches) {
      throw new HttpError(401, "Invalid email or password.");
    }

    if (!user.isActive) {
      throw new HttpError(403, "This account is disabled.");
    }

    const safeUser: UserRow = {
      id: user.id,
      email: user.email,
      role: user.role,
      doctorId: user.doctorId,
      nurseId: user.nurseId,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };

    const token = generateToken(user.id);
    const session = await refreshTokenService.create(user.id);

    return {
      user: safeUser,
      token,
      refreshToken: session.refreshToken,
      expiresAt: session.expiresAt,
    };
  },

  async refresh(refreshToken: string): Promise<LoginResult> {
    const session = await refreshTokenService.rotate(refreshToken);

    const user = await authService.getCurrentUser(session.userId);

    return {
      user,
      token: generateToken(user.id),
      refreshToken: session.refreshToken,
      expiresAt: session.expiresAt,
    };
  },

  async logout(refreshToken: string | null): Promise<void> {
    if (refreshToken) {
      await refreshTokenService.revoke(refreshToken);
    }
  },

  async getCurrentUser(userId: number): Promise<UserRow> {
    const user = await authRepository.findById(userId);

    if (!user) {
      throw new HttpError(401, "User account not found.");
    }

    if (!user.isActive) {
      throw new HttpError(403, "This account is disabled.");
    }

    return user;
  },
};
