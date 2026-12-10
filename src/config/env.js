import "dotenv/config";
import { z } from "zod";

// Validates all required environment variables at startup so misconfigured servers fail fast.
const booleanString = (defaultValue) =>
  z
    .enum(["true", "false"])
    .default(defaultValue ? "true" : "false")
    .transform((value) => value === "true");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("production"),
  PORT: z.coerce.number().int().positive().default(5000),
  CORS_ORIGIN: z.string().default("*"),
  COOKIE_SECURE: booleanString(false),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(1433),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  DB_NAME: z.string().default("scalable_db"),
  DB_POOL_MAX: z.coerce.number().int().positive().default(10),
  DB_ENCRYPT: booleanString(true),
  DB_TRUST_CERT: booleanString(true),
  RATE_LIMIT_ENABLED: booleanString(true),
  AWS_REGION: z.string().default("ap-south-1"),
  ASG_NAME: z.string().default("backend-asg"),
  RDS_INSTANCE_ID: z.string().default("database-1")
});

export const parseEnv = (rawEnv) => {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration -> ${problems}`);
  }
  return Object.freeze(result.data);
};

export const env = parseEnv(process.env);
export const isProduction = env.NODE_ENV === "production";
