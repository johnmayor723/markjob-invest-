import { Router } from "express";
import fs from "node:fs";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { jobApplicationSchema, jobSchema, marketerApplySchema } from "@markjob/shared";
import { prisma } from "../db";
import { HttpError, notFound, parse, str } from "../lib/http";
import { requireAuth, requirePerm as P } from "../middleware/auth";
import { absPath, relPath, uploader } from "../lib/upload";
import { audit } from "../lib/audit";
import { config } from "../config";
import { hashPassword, issueTokens, makeReferralCode } from "../lib/tokens";
import { sendMail } from "../lib/mailer";
import { newSellerCode } from "../services/sellers";
import { publicUser } from "./auth";

const limiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: config.env === "test" ? 1000 : 10, standardHeaders: true, legacyHeaders: false });

/* Public: careers and marketer sign-up (mounted at /v1) */
export const careersRouter = Router();

const openJobs = () => ({ status: "OPEN" as const, OR: [{ closesAt: null }, { closesAt: { gte: new Date() } }] });

careersRouter.get("/careers", async (_req, res) => {
  const jobs = await prisma.job.findMany({ where: openJobs(), orderBy: { createdAt: "desc" }, select: { id: true, slug: true, title: true, department: true, location: true, type: true, summary: true, closesAt: true, createdAt: true } });
  res.json({ jobs });
});

careersRouter.get("/careers/:slug", async (req, res) => {
  const job = await prisma.job.findFirst({ where: { slug: req.params.slug, ...openJobs() }, select: { id: true, slug: true, title: true, department: true, location: true, type: true, summary: true, description: true, closesAt: true, createdAt: true } });
  if (!job) throw notFound("This role is closed or doesn't exist");
  res.json({ job });
});

const cvUpload = uploader("cv").single("cv");
careersRouter.post("/careers/:slug/apply", limiter, cvUpload, async (req, res) => {
  const job = await prisma.job.findFirst({ where: { slug: req.params.slug, ...openJobs() } });
  if (!job) throw notFound("This role is closed or doesn't exist");
  if (!req.file) throw new HttpError(422, "Attach your CV", { cv: ["Required"] });
  if (req.file.mimetype !== "application/pdf") {
    fs.rmSync(req.file.path, { force: true });
    throw new HttpError(422, "Upload your CV as a PDF", { cv: ["PDF only"] });
  }
  const input = parse(jobApplicationSchema, req.body);
  const dup = await prisma.jobApplication.findFirst({ where: { jobId: job.id, email: input.email } });
  if (dup) {
    fs.rmSync(req.file.path, { force: true });
    throw new HttpError(409, "You've already applied for this role. We'll be in touch.");
  }
  const app = await prisma.jobApplication.create({ data: { ...input, location: input.location || null, linkedin: input.linkedin || null, coverNote: input.coverNote || null, jobId: job.id, cvFile: relPath("cv", req.file)! } });
  await sendMail(input.email, `Application received: ${job.title}`, `Thank you for applying to Markjob Real Estate for the ${job.title} role. We review every application and will contact you if you're shortlisted.`);
  res.status(201).json({ id: app.id });
});

/** Independent marketer sign-up: creates the account in PENDING state and signs them in to finish onboarding. */
careersRouter.post("/marketers/apply", limiter, async (req, res) => {
  const input = parse(marketerApplySchema, req.body);
  if (await prisma.user.findUnique({ where: { email: input.email } })) {
    throw new HttpError(409, "An account with this email already exists. Sign in, or ask Markjob to make you a marketer.", { email: ["Already registered"] });
  }
  let referralCode = makeReferralCode(input.firstName);
  while (await prisma.user.findUnique({ where: { referralCode } })) referralCode = makeReferralCode(input.firstName);
  const user = await prisma.user.create({
    data: {
      email: input.email, phone: input.phone, firstName: input.firstName, lastName: input.lastName,
      passwordHash: await hashPassword(input.password), referralCode, role: "MARKETER",
      sellerProfile: { create: { type: "INDEPENDENT", code: await newSellerCode("INDEPENDENT"), commissionRate: config.marketerCommission, status: "PENDING", region: input.region || null, experience: input.experience || null } },
    },
  });
  await audit(user.id, "marketer.apply", "User", user.id);
  res.status(201).json({ user: publicUser(user), ...(await issueTokens(user)) });
});

/* Back office: job roles and applications (mounted at /v1/admin) */
export const careersAdminRouter = Router();
careersAdminRouter.use(requireAuth, P("careers.manage"));

careersAdminRouter.get("/jobs", async (_req, res) => {
  const jobs = await prisma.job.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { applications: true } } } });
  const fresh = await prisma.jobApplication.groupBy({ by: ["jobId"], where: { status: "RECEIVED" }, _count: true });
  const f = new Map(fresh.map((x) => [x.jobId, x._count]));
  res.json({ jobs: jobs.map(({ _count, ...j }) => ({ ...j, applications: _count.applications, newApplications: f.get(j.id) ?? 0 })) });
});

careersAdminRouter.get("/jobs/:id", async (req, res) => {
  const job = await prisma.job.findUnique({ where: { id: req.params.id } });
  if (!job) throw notFound();
  res.json({ job });
});

careersAdminRouter.post("/jobs", async (req, res) => {
  const input = parse(jobSchema, req.body);
  if (await prisma.job.findUnique({ where: { slug: input.slug } })) throw new HttpError(409, "That web address is taken", { slug: ["Taken"] });
  const job = await prisma.job.create({ data: { ...input, postedById: req.auth!.userId } });
  await audit(req.auth!.userId, "job.create", "Job", job.id);
  res.status(201).json({ job });
});

careersAdminRouter.patch("/jobs/:id", async (req, res) => {
  const input = parse(jobSchema.partial(), req.body);
  const job = await prisma.job.update({ where: { id: req.params.id }, data: input }).catch(() => null);
  if (!job) throw notFound();
  await audit(req.auth!.userId, "job.update", "Job", job.id, { status: input.status });
  res.json({ job });
});

careersAdminRouter.get("/applications", async (req, res) => {
  const jobId = str(req.query.jobId);
  const status = str(req.query.status);
  const applications = await prisma.jobApplication.findMany({
    where: { ...(jobId ? { jobId } : {}), ...(status ? { status: status as never } : {}) },
    orderBy: { createdAt: "desc" },
    take: 300,
    include: { job: { select: { id: true, title: true } } },
  });
  res.json({ applications });
});

careersAdminRouter.patch("/applications/:id", async (req, res) => {
  const input = z.object({ status: z.enum(["RECEIVED", "SHORTLISTED", "INTERVIEW", "OFFER", "HIRED", "REJECTED"]).optional(), notes: z.string().trim().max(2000).optional() }).parse(req.body);
  const a = await prisma.jobApplication.update({ where: { id: req.params.id }, data: input }).catch(() => null);
  if (!a) throw notFound();
  await audit(req.auth!.userId, "application.update", "JobApplication", a.id, { status: input.status });
  res.json({ ok: true });
});

careersAdminRouter.get("/applications/:id/cv", async (req, res) => {
  const a = await prisma.jobApplication.findUnique({ where: { id: req.params.id } });
  if (!a) throw notFound();
  const p = absPath(a.cvFile);
  if (!fs.existsSync(p)) throw notFound("File missing");
  res.sendFile(p);
});
