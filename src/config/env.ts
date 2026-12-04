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

const jwtSecret = readEnv("JWT_SECRET");

if (jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters.");
}

const bcryptRounds = Number(process.env.BCRYPT_ROUNDS ?? 10);

if (!Number.isInteger(bcryptRounds) || bcryptRounds < 8 || bcryptRounds > 14) {
  throw new Error("BCRYPT_ROUNDS must be an integer between 8 and 14.");
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: readPort("PORT", 3000),
  db: {
    host: readEnv("DB_HOST"),
    port: readPort("DB_PORT", 5432),
    user: readEnv("DB_USER"),
    password: readEnv("DB_PASSWORD"),
    name: readEnv("DB_NAME"),
  },
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1h",
  bcryptRounds,
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
};
