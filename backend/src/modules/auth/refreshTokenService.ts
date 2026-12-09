import { env } from "../../config/env";
import { HttpError } from "../../errors/HttpError";

import {
  generateRefreshToken,
  hashRefreshToken,
  isValidRefreshToken,
} from "../../utils/refreshToken";

import { refreshTokenRepository } from "./refreshTokenRepository";

interface RefreshSession {
  refreshToken: string;
  expiresAt: Date;
}

interface RotatedSession extends RefreshSession {
  userId: number;
}

export const refreshTokenService = {
  async create(userId: number): Promise<RefreshSession> {
    const token = generateRefreshToken();

    const expiresAt = new Date(Date.now() + env.refreshTokenExpiresIn * 1000);

    await refreshTokenRepository.create({
      userId,
      tokenHash: hashRefreshToken(token),
      expiresAt,
    });

    return {
      refreshToken: token,
      expiresAt,
    };
  },

  async rotate(token: string): Promise<RotatedSession> {
    if (!isValidRefreshToken(token)) {
      throw new HttpError(401, "Invalid refresh token.");
    }

    const newToken = generateRefreshToken();

    const session = await refreshTokenRepository.rotate({
      oldTokenHash: hashRefreshToken(token),
      newTokenHash: hashRefreshToken(newToken),
    });

    if (!session) {
      throw new HttpError(401, "Invalid or expired refresh token.");
    }

    return {
      userId: session.userId,
      refreshToken: newToken,
      expiresAt: session.expiresAt,
    };
  },

  async revoke(token: string): Promise<void> {
    if (!isValidRefreshToken(token)) {
      return;
    }

    await refreshTokenRepository.revoke(hashRefreshToken(token));
  },
};
