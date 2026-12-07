import { pool } from "../../db/database";

interface CreateRefreshTokenInput {
  userId: number;
  tokenHash: string;
  expiresAt: Date;
}

interface RotateRefreshTokenInput {
  oldTokenHash: string;
  newTokenHash: string;
}

interface RefreshTokenUser {
  userId: number;
  expiresAt: Date;
}

export const refreshTokenRepository = {
  async create(input: CreateRefreshTokenInput): Promise<void> {
    await pool.query(
      `INSERT INTO RefreshTokens (
         UserID,
         TokenHash,
         ExpiresAt
       )
       VALUES ($1, $2, $3)`,
      [input.userId, input.tokenHash, input.expiresAt]
    );
  },

  async rotate(
    input: RotateRefreshTokenInput
  ): Promise<RefreshTokenUser | null> {
    const { rows } = await pool.query<RefreshTokenUser>(
      `UPDATE RefreshTokens AS rt
       SET TokenHash = $2
       FROM Users AS u
       WHERE rt.TokenHash = $1
         AND rt.UserID = u.UserID
         AND rt.RevokedAt IS NULL
         AND rt.ExpiresAt > CURRENT_TIMESTAMP
         AND u.IsActive = TRUE
      RETURNING
  rt.UserID AS "userId",
  rt.ExpiresAt AS "expiresAt"`,
      [input.oldTokenHash, input.newTokenHash]
    );

    return rows[0] ?? null;
  },

  async revoke(tokenHash: string): Promise<void> {
    await pool.query(
      `UPDATE RefreshTokens
       SET RevokedAt = CURRENT_TIMESTAMP
       WHERE TokenHash = $1
         AND RevokedAt IS NULL`,
      [tokenHash]
    );
  },

  async revokeAllForUser(userId: number): Promise<void> {
    await pool.query(
      `UPDATE RefreshTokens
       SET RevokedAt = CURRENT_TIMESTAMP
       WHERE UserID = $1
         AND RevokedAt IS NULL`,
      [userId]
    );
  },
};
