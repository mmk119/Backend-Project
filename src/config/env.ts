import dotenv from "dotenv";

dotenv.config({ quiet: true });

function readEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} must be set in .env.`);
  }

  return value;
}

function readPort(name: string, fallback: number): number {
  const port = Number(process.env[name] ?? fallback);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be an integer between 1 and 65535.`);
  }

  return port;
}

function readDuration(name: string, fallback: string): number {
  const value = process.env[name] ?? fallback;
  const match = /^([1-9]\d*)(s|m|h|d)$/.exec(value);

  if (!match) {
    throw new Error(`${name} must be a valid duration, such as 15m, 1h or 7d.`);
  }

  const amount = Number(match[1]);

  const units: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };

  const seconds = amount * units[match[2]];

  if (!Number.isSafeInteger(seconds) || seconds > 2147483647) {
    throw new Error(`${name} is outside the allowed range.`);
  }

  return seconds;
}

// JWT secret validation
const jwtSecret = readEnv("JWT_SECRET");

if (jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters.");
}

// Password hashing configuration
const bcryptRounds = Number(process.env.BCRYPT_ROUNDS ?? 10);

if (!Number.isInteger(bcryptRounds) || bcryptRounds < 8 || bcryptRounds > 14) {
  throw new Error("BCRYPT_ROUNDS must be an integer between 8 and 14.");
}

export const env = {
  // Application configuration
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: readPort("PORT", 3000),

  // PostgreSQL configuration
  db: {
    host: readEnv("DB_HOST"),
    port: readPort("DB_PORT", 5432),
    user: readEnv("DB_USER"),
    password: readEnv("DB_PASSWORD"),
    name: readEnv("DB_NAME"),
  },

  // Authentication configuration
  jwtSecret,
  jwtExpiresIn: readDuration("JWT_EXPIRES_IN", "15m"),
  refreshTokenExpiresIn: readDuration("REFRESH_TOKEN_EXPIRES_IN", "7d"),

  // Password security
  bcryptRounds,

  // Frontend configuration
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
};
