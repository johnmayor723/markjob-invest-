import "dotenv/config";
import path from "node:path";

function req(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === "") throw new Error(`Missing env var ${name}`);
  return v;
}

const env = process.env.NODE_ENV ?? "development";

export const config = {
  env,
  isProd: env === "production",
  port: Number(process.env.PORT ?? 4000),
  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:3000").split(",").map((s) => s.trim()).filter(Boolean),
  webUrl: process.env.WEB_URL ?? "http://localhost:3000",
  jwtAccessSecret: req("JWT_ACCESS_SECRET"),
  jwtRefreshSecret: req("JWT_REFRESH_SECRET"),
  accessTtlSeconds: 15 * 60,
  refreshTtlDays: 30,
  paystackSecret: process.env.PAYSTACK_SECRET_KEY ?? "",
  uploadDir: path.resolve(process.env.UPLOAD_DIR ?? "./uploads"),
  referralReward: Number(process.env.REFERRAL_REWARD ?? 50000),
  /** Default commission, % of each confirmed client payment. Placeholders until Markjob confirms its rates. */
  marketerCommission: Number(process.env.MARKETER_COMMISSION_PERCENT ?? 10),
  staffCommission: Number(process.env.STAFF_COMMISSION_PERCENT ?? 0),
};

if (config.isProd) {
  for (const k of ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"] as const) {
    if ((process.env[k] ?? "").startsWith("change-me") || (process.env[k] ?? "").length < 32) {
      throw new Error(`${k} must be a long random secret in production`);
    }
  }
}

/** Mock checkout is only for local development and tests: never when a real key is set or in production. */
export const mockPaymentsEnabled = !config.paystackSecret && !config.isProd;
