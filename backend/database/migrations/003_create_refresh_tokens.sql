
BEGIN;

CREATE TABLE RefreshTokens (
    RefreshTokenID BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    UserID INTEGER NOT NULL,

    TokenHash VARCHAR(64) NOT NULL UNIQUE,

    CreatedAt TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    ExpiresAt TIMESTAMPTZ NOT NULL,

    RevokedAt TIMESTAMPTZ,

    CONSTRAINT fk_refresh_token_user
        FOREIGN KEY (UserID)
        REFERENCES Users(UserID)
        ON DELETE CASCADE,

    CONSTRAINT chk_refresh_token_hash
        CHECK (TokenHash ~ '^[a-f0-9]{64}$'),

    CONSTRAINT chk_refresh_token_expiration
        CHECK (ExpiresAt > CreatedAt),

    CONSTRAINT chk_refresh_token_revocation
        CHECK (RevokedAt IS NULL OR RevokedAt >= CreatedAt)
);

CREATE INDEX idx_refresh_tokens_user
    ON RefreshTokens(UserID);

CREATE INDEX idx_refresh_tokens_expiration
    ON RefreshTokens(ExpiresAt);

COMMIT;
