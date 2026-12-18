import { Router } from "express";
import { leadSchema, siteVisitSchema } from "@markjob/shared";
import { prisma } from "../db";
import { badRequest, notFound, parse, str } from "../lib/http";
import { priceFor } from "../services/holdings";

export const publicRouter = Router();

publicRouter.get("/estates", async (req, res) => {
  const status = str(req.query.status);
  const estates = await prisma.estate.findMany({
    where: { published: true, ...(status ? { status: status as never } : {}) },
    orderBy: { createdAt: "asc" },
    include: {
      propertyTypes: { where: { available: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, kind: true } },
      _count: { select: { plots: { where: { status: "AVAILABLE" } } } },
    },
  });
  res.json({
    estates: estates.map(({ _count, ...e }) => ({ ...e, availablePlots: _count.plots })),
  });
});

publicRouter.get("/estates/:slug", async (req, res) => {
  const estate = await prisma.estate.findFirst({
    where: { slug: req.params.slug, published: true },
    include: {
      propertyTypes: { where: { available: true }, orderBy: { sortOrder: "asc" } },
      plans: { where: { active: true }, orderBy: { months: "asc" } },
      updates: { orderBy: { publishedAt: "desc" }, take: 3 },
    },
  });
  if (!estate) throw notFound("Estate not found");
  const plotStats = await prisma.plot.groupBy({ by: ["status"], where: { estateId: estate.id }, _count: true });
  const sizes = await prisma.plot.groupBy({ by: ["sizeSqm"], where: { estateId: estate.id, status: "AVAILABLE" }, _count: true, orderBy: { sizeSqm: "asc" } });
  res.json({
    estate,
    plotStats: Object.fromEntries(plotStats.map((p) => [p.status, p._count])),
    availableSizes: sizes.map((s) => ({ sizeSqm: s.sizeSqm, count: s._count })),
  });
});

/** Plot map: number, size, status and polygon for every plot. Cached briefly. */
publicRouter.get("/estates/:slug/plots", async (req, res) => {
  const estate = await prisma.estate.findFirst({ where: { slug: req.params.slug, published: true }, select: { id: true } });
  if (!estate) throw notFound("Estate not found");
  const status = str(req.query.status);
  const size = Number(str(req.query.size)) || undefined;
  const plots = await prisma.plot.findMany({
    where: { estateId: estate.id, ...(status ? { status: status as never } : {}), ...(size ? { sizeSqm: size } : {}) },
    orderBy: { number: "asc" },
    select: { id: true, number: true, sizeSqm: true, status: true, ...(str(req.query.polygons) === "1" ? { polygon: true } : {}) },
  });
  res.set("Cache-Control", "public, max-age=30").json({ plots });
});

/** Buildings and units for sale, block by block (no build costs, no owners). */
publicRouter.get("/estates/:slug/units", async (req, res) => {
  const estate = await prisma.estate.findFirst({ where: { slug: req.params.slug, published: true }, select: { id: true } });
  if (!estate) throw notFound("Estate not found");
  const propertyTypeId = str(req.query.propertyTypeId);
  const types = await prisma.assetType.findMany({
    where: { estateId: estate.id, ...(propertyTypeId ? { propertyTypeId } : {}) },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true, code: true, name: true, blockSuffix: true, unitWord: true, unitsPerBlock: true, propertyTypeId: true,
      blocks: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true, code: true, units: { orderBy: { number: "asc" }, select: { id: true, number: true, status: true } } } },
    },
  });
  res.set("Cache-Control", "public, max-age=30").json({
    types: types.map((t) => ({
      ...t,
      available: t.blocks.reduce((n, b) => n + b.units.filter((u) => u.status === "AVAILABLE").length, 0),
      blocks: t.blocks.map((b) => ({ ...b, label: `${b.name} ${t.blockSuffix}`, units: b.units.map((u) => ({ ...u, label: t.unitsPerBlock === 1 ? `${b.name} ${t.blockSuffix}` : `${b.name} ${t.blockSuffix} – ${t.unitWord} ${u.number}` })) })),
    })),
  });
});

publicRouter.get("/property-types/:id/quote", async (req, res) => {
  const pt = await prisma.propertyType.findUnique({ where: { id: req.params.id }, include: { estate: { include: { plans: { where: { active: true }, orderBy: { months: "asc" } } } } } });
  if (!pt) throw notFound();
  const plotId = str(req.query.plotId);
  const plot = plotId ? await prisma.plot.findFirst({ where: { id: plotId, estateId: pt.estateId } }) : null;
  const price = priceFor(pt.kind, pt.price, plot?.sizeSqm);
  res.json({ propertyType: pt, plot, price, plans: pt.estate.plans });
});

publicRouter.get("/posts", async (_req, res) => {
  const posts = await prisma.post.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" }, select: { slug: true, title: true, category: true, excerpt: true, publishedAt: true } });
  res.json({ posts });
});

publicRouter.get("/posts/:slug", async (req, res) => {
  const post = await prisma.post.findFirst({ where: { slug: req.params.slug, published: true } });
  if (!post) throw notFound("Article not found");
  res.json({ post });
});

async function estateIdFor(slug?: string) {
  if (!slug) return undefined;
  return (await prisma.estate.findUnique({ where: { slug }, select: { id: true } }))?.id;
}

publicRouter.post("/leads", async (req, res) => {
  const input = parse(leadSchema, req.body);
  const lead = await prisma.lead.create({
    data: { name: input.name, phone: input.phone, email: input.email || null, message: input.message || null, source: input.source ?? "website", estateId: await estateIdFor(input.estateSlug || undefined) },
  });
  res.status(201).json({ id: lead.id });
});

publicRouter.post("/site-visits", async (req, res) => {
  const input = parse(siteVisitSchema, req.body);
  const estateId = await estateIdFor(input.estateSlug || undefined);
  if (!estateId) throw notFound("Choose an estate to visit");
  if (input.preferredDate < new Date(new Date().toDateString())) throw badRequest("Pick a date from today onwards");
  const v = await prisma.siteVisit.create({
    data: { name: input.name, phone: input.phone, email: input.email || null, message: input.message || null, estateId, preferredDate: input.preferredDate },
  });
  res.status(201).json({ id: v.id });
});
