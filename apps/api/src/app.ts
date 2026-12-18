import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import { config } from "./config";
import { errorHandler } from "./lib/http";
import { authRouter } from "./routes/auth";
import { publicRouter } from "./routes/public";
import { filesRouter, meRouter } from "./routes/me";
import { paymentsRouter, webhookRouter } from "./routes/payments";
import { salesAdminRouter } from "./routes/sales";
import { agentRouter } from "./routes/agent";
import { careersAdminRouter, careersRouter } from "./routes/careers";
import { approvalsRouter, requestsRouter } from "./routes/requests";
import { assetsRouter } from "./routes/assets";
import { adminRouter } from "./routes/admin";
import { prisma } from "./db";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || config.corsOrigins.includes(origin)),
      credentials: false,
    }),
  );
  if (config.env !== "test") app.use(morgan(config.isProd ? "combined" : "dev"));

  // Webhooks need the raw body for signature checks, so they go before the JSON parser
  app.use("/v1/webhooks", webhookRouter);
  app.use(express.json({ limit: "200kb" }));
  app.use(express.urlencoded({ extended: false }));

  app.get("/health", async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true });
  });

  app.use("/v1/auth", authRouter);
  app.use("/v1", publicRouter);
  app.use("/v1/me", meRouter);
  app.use("/v1/files", filesRouter);
  app.use("/v1/payments", paymentsRouter);
  app.use("/v1", careersRouter);
  app.use("/v1/agent", agentRouter);
  app.use("/v1/requests", requestsRouter);
  app.use("/v1/assets", assetsRouter);
  app.use("/v1", approvalsRouter);
  app.use("/v1/admin", adminRouter);
  app.use("/v1/admin", salesAdminRouter);
  app.use("/v1/admin", careersAdminRouter);
  app.use((_req, res) => res.status(404).json({ error: "Not found" }));
  app.use(errorHandler);
  return app;
}
