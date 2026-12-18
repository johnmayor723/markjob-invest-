/**
 * Seeds Markjob's real estate data (Heirs Garden plots from the surveyed layout) plus demo accounts.
 * Prices, payment plans and valuations marked DEMO are placeholders: replace them in the admin before launch.
 */
import { blockNames, EXTRA_PRODUCTS, HEIRS_ASSET_TYPES } from "./heirs-asset-register";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const prisma = new PrismaClient();
export const STANDARD_SIZES = [300, 450, 600];
function plotSize(measured: number): { sizeSqm: number; status: "AVAILABLE" | "RESERVED" } {
  if (measured < 250 || measured > 700) return { sizeSqm: measured, status: "RESERVED" };
  const sizeSqm = STANDARD_SIZES.reduce((a, b) => (Math.abs(b - measured) < Math.abs(a - measured) ? b : a));
  return { sizeSqm, status: "AVAILABLE" };
}
const monthsAgo = (n: number) => { const d = new Date(); d.setMonth(d.getMonth() - n); return d; };

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(9).toString("base64url");
  const admin = await prisma.user.upsert({
    where: { email: "admin@markjobestate.com" },
    update: {},
    create: {
      email: "admin@markjobestate.com",
      phone: "07025852124",
      firstName: "Markjob",
      lastName: "Admin",
      role: "ADMIN",
      kycStatus: "APPROVED",
      referralCode: "MARKJOB",
      passwordHash: await bcrypt.hash(adminPassword, 11),
    },
  });

  const heirs = await prisma.estate.upsert({
    where: { slug: "heirs-garden" },
    update: {},
    create: {
      slug: "heirs-garden",
      name: "Heirs Garden Estate",
      location: "Mowo, Lagos–Badagry Expressway, Lagos",
      status: "OFF_PLAN",
      summary: "A gated estate of 853 surveyed plots with detached duplexes, terraces and apartments, and its own mall and event centre at the gate.",
      description:
        "Heirs Garden is a gated estate on the Lagos–Badagry Expressway, planned with detached duplexes, terraces and apartment blocks around a paved road network, with the Markjob Mall and an event centre at the entrance.\n\nBuy a serviced plot and build, or buy one of Markjob's house types off-plan and watch it go up from your investor account.",
      sizeAcres: 181.8,
      titleDocument: "Global C of O",
      heroImage: "/img/gate.jpg",
      gallery: ["/img/boulevard.jpg", "/img/duplex.jpg", "/img/living.jpg", "/img/kitchen.jpg", "/img/terrace.jpg", "/img/apartments.jpg", "/img/street.jpg", "/img/sunset.jpg"],
      amenities: ["Gated entrance with gatehouse", "Paved road network", "Markjob Mall at the gate", "Event centre"],
      tourUrl: "/tour/index.html",
      mapQuery: "Mowo, Lagos-Badagry Expressway, Lagos",
      initialDepositFrom: 467500,
    },
  });

  const land = await prisma.propertyType.upsert({
    where: { estateId_slug: { estateId: heirs.id, slug: "serviced-plot" } },
    update: {},
    create: { estateId: heirs.id, slug: "serviced-plot", name: "Serviced plot", kind: "LAND", price: 10000 /* DEMO per m² */, image: "/img/street.jpg", description: "Plots from 300 to 600 m² on the surveyed estate layout.", sortOrder: 0 },
  });
  const houses = [
    { slug: "4-bed-detached-duplex", name: "4-bed detached duplex", kind: "HOUSE" as const, bedrooms: 4, image: "/img/duplex.jpg", sortOrder: 1 },
    { slug: "terrace", name: "Terrace", kind: "HOUSE" as const, image: "/img/terrace.jpg", sortOrder: 2 },
    { slug: "apartments", name: "2 & 3-bed apartments", kind: "APARTMENT" as const, image: "/img/apartments.jpg", sortOrder: 3 },
  ];
  for (const h of houses) {
    await prisma.propertyType.upsert({
      where: { estateId_slug: { estateId: heirs.id, slug: h.slug } },
      update: {},
      create: { ...h, estateId: heirs.id, price: null /* price on request until Markjob confirms */ },
    });
  }

  if (!(await prisma.paymentPlan.count({ where: { estateId: heirs.id } }))) {
    await prisma.paymentPlan.createMany({
      data: [
        { estateId: heirs.id, name: "Outright", months: 0, depositPercent: 100, markupPercent: 0 },
        { estateId: heirs.id, name: "6 months", months: 6, depositPercent: 30, markupPercent: 5 }, // DEMO
        { estateId: heirs.id, name: "12 months", months: 12, depositPercent: 30, markupPercent: 10 }, // DEMO
      ],
    });
  }

  if (!(await prisma.plot.count({ where: { estateId: heirs.id } }))) {
    const layout = JSON.parse(fs.readFileSync(path.join(__dirname, "heirs-garden-plots.json"), "utf8")) as { plots: { id: number; m2: number; p: number[][] }[] };
    // Sizes are measured from the layout drawing, so they are snapped to the brochure's standard plot sizes.
    // Shapes outside 250–700 m² (corner blocks, commercial parcels, drawing artefacts) are held back until surveyed.
    await prisma.plot.createMany({ data: layout.plots.map((p) => ({ estateId: heirs.id, number: p.id, ...plotSize(p.m2), polygon: p.p })) });
  }

  const allTypes = await prisma.propertyType.findMany({ where: { estateId: heirs.id } });
  const landSteps = ["Survey and beacons", "Perimeter fence and gate", "Road network", "Drainage", "Power supply"];
  const houseSteps = ["Site cleared", "Foundation", "Walls to roof", "Roofing", "Finishing and handover"];
  for (const t of allTypes) {
    if (await prisma.milestone.count({ where: { propertyTypeId: t.id } })) continue;
    const steps = t.kind === "LAND" ? landSteps : houseSteps;
    await prisma.milestone.createMany({ data: steps.map((name, i) => ({ propertyTypeId: t.id, name, sortOrder: i })) });
  }

  await prisma.estate.upsert({
    where: { slug: "markjob-mall" },
    update: {},
    create: {
      slug: "markjob-mall",
      name: "Markjob Mall & Event Centre",
      location: "Heirs Garden gate, Lagos–Badagry Expressway",
      status: "PLANNED",
      summary: "Shops, banking halls, a cinema and an event hall at the entrance to Heirs Garden.",
      description: "A four-storey mall with shops, banking halls and a cinema, beside a two-floor event centre. Register interest to be told when shop space opens.",
      heroImage: "/img/mall.jpg",
      gallery: ["/img/mall.jpg"],
      amenities: ["Shops", "Banking halls", "Cinema", "Event hall"],
      tourUrl: "/tour/interior.html#mall-0",
    },
  });

  const posts = [
    {
      slug: "title-documents-explained",
      title: "C of O, Governor's Consent, survey plan: what each one proves",
      category: "Title documents",
      excerpt: "The papers that protect a land purchase in Lagos, and which ones you receive when you buy at Heirs Garden.",
      body: "When you buy land in Lagos, three documents do most of the work.\n\nA Certificate of Occupancy (C of O) is the state's grant of the right to occupy the land. A global C of O covers a whole estate; individual plots are carved out of it.\n\nGovernor's Consent records a later transfer of land that already has a C of O. Buying a plot inside an estate with a global C of O usually leads to a deed of assignment and, later, consent for your plot.\n\nA survey plan, drawn by a registered surveyor, shows the exact boundaries and size of your plot.\n\nAt Heirs Garden, your offer letter and contract are issued when you buy, and your survey plan and deed of assignment are released in your account once the plot is fully paid.",
    },
    {
      slug: "buying-land-on-instalments",
      title: "Buying land on instalments without the risk",
      category: "Payment plans",
      excerpt: "How instalment plans work, what you pay up front, and how to track every payment.",
      body: "An instalment plan lets you secure a plot with a deposit and spread the rest over several months.\n\nYour plot is reserved for you as soon as the deposit is paid. Each payment you make shows up in your investor account with a receipt, along with your balance and the date of the next instalment.\n\nOnce the plot is fully paid, your survey plan and deed of assignment are released and the plot is allocated to you.",
    },
    {
      slug: "living-on-the-lagos-badagry-axis",
      title: "Living on the Lagos–Badagry axis",
      category: "Area guide",
      excerpt: "Why the Lagos–Badagry Expressway corridor is drawing buyers, and what to check before you visit.",
      body: "The Lagos–Badagry Expressway links Lagos to the Seme border and the wider West African coast.\n\nBefore you buy anywhere on the corridor, visit in person, check the title documents, and ask how roads, drainage and power will be delivered on the estate. You can book a free inspection of Heirs Garden from the estate page.",
    },
  ];
  for (const p of posts) {
    await prisma.post.upsert({ where: { slug: p.slug }, update: {}, create: { ...p, published: true, publishedAt: new Date() } });
  }

  // Asset register from the Heirs project budget: 112 blocks named after virtues, 344 units
  for (const x of EXTRA_PRODUCTS) {
    await prisma.propertyType.upsert({ where: { estateId_slug: { estateId: heirs.id, slug: x.slug } }, update: {}, create: { ...x, estateId: heirs.id, price: null, available: false } });
  }
  if (!(await prisma.assetType.count({ where: { estateId: heirs.id } }))) {
    const names = blockNames();
    for (const [i, t] of HEIRS_ASSET_TYPES.entries()) {
      const product = await prisma.propertyType.findUniqueOrThrow({ where: { estateId_slug: { estateId: heirs.id, slug: t.product } } });
      const at = await prisma.assetType.create({
        data: { estateId: heirs.id, code: t.code, name: t.name, propertyTypeId: product.id, blockSuffix: t.blockSuffix, unitWord: t.unitWord, unitsPerBlock: t.unitsPerBlock, gfaPerBlock: t.gfaPerBlock, costPerSqm: t.costPerSqm, sortOrder: i },
      });
      for (const [b, name] of names[t.code].entries()) {
        await prisma.block.create({
          data: {
            estateId: heirs.id, assetTypeId: at.id, name, code: `${t.code}-${String(b + 1).padStart(2, "0")}`, sortOrder: b,
            units: { create: Array.from({ length: t.unitsPerBlock }, (_, n) => ({ estateId: heirs.id, number: n + 1 })) },
          },
        });
      }
    }
  }

  // Demo sales team: a manager, a staff seller, an active independent marketer and one still onboarding
  let demoMarketerId: string | undefined;
  if (process.env.SEED_DEMO !== "0") {
    const pw = await bcrypt.hash("DemoSales2026", 11);
    const people = [
      { email: "manager@markjob.test", firstName: "Funmi", lastName: "Lawal", role: "MANAGER" as const, profile: { type: "STAFF" as const, code: "MJS-1000", commissionRate: 0, status: "ACTIVE" as const } },
      { email: "tobi.staff@markjob.test", firstName: "Tobi", lastName: "Adeyemi", role: "STAFF" as const, profile: { type: "STAFF" as const, code: "MJS-1001", commissionRate: 0, status: "ACTIVE" as const } },
      { email: "kemi.marketer@markjob.test", firstName: "Kemi", lastName: "Balogun", role: "MARKETER" as const, kycStatus: "APPROVED" as const, profile: { type: "INDEPENDENT" as const, code: "MJA-2001", commissionRate: 10, status: "ACTIVE" as const, region: "Lagos Island", bankName: "DEMO Bank", accountName: "Kemi Balogun", accountNumber: "0000000001", agreementAcceptedAt: new Date(), approvedAt: new Date() } },
      { email: "chinedu.marketer@markjob.test", firstName: "Chinedu", lastName: "Eze", role: "MARKETER" as const, profile: { type: "INDEPENDENT" as const, code: "MJA-2002", commissionRate: 10, status: "PENDING" as const, region: "Badagry" } },
    ];
    for (const [i, p] of people.entries()) {
      const u = await prisma.user.upsert({
        where: { email: p.email },
        update: {},
        create: { email: p.email, firstName: p.firstName, lastName: p.lastName, role: p.role, kycStatus: p.kycStatus ?? "NONE", phone: `0800000010${i}`, referralCode: `${p.firstName.toUpperCase()}SALES`, passwordHash: pw, sellerProfile: { create: p.profile } },
      });
      if (p.profile.code === "MJA-2001") demoMarketerId = u.id;
    }
    const jobs = [
      { slug: "sales-executive", title: "Sales Executive", department: "Sales", location: "Lagos (Ajah office) and Heirs Garden site", type: "FULL_TIME" as const, summary: "Take buyers from first enquiry to signed contract, and lead site inspections at Heirs Garden.", description: "DEMO role description. Replace with Markjob's own.\n\nWhat you'll do\n- Respond to enquiries and book site inspections\n- Explain plot sizes, prices and payment plans\n- Follow up instalments with your clients\n\nWhat you'll need\n- 2+ years selling property or financial products\n- Your own transport is a plus" },
      { slug: "site-engineer", title: "Site Engineer", department: "Construction", location: "Heirs Garden, Lagos–Badagry Expressway", type: "FULL_TIME" as const, summary: "Supervise roads, drainage and housing works on site and report progress weekly.", description: "DEMO role description. Replace with Markjob's own.\n\n- B.Eng Civil Engineering, COREN registration preferred\n- 3+ years on building or estate projects" },
      { slug: "customer-care-officer", title: "Customer Care Officer", department: "Operations", location: "Lagos", type: "FULL_TIME" as const, summary: "Help clients with payments, documents and allocation questions by phone, email and WhatsApp.", description: "DEMO role description. Replace with Markjob's own." },
    ];
    for (const j of jobs) await prisma.job.upsert({ where: { slug: j.slug }, update: {}, create: { ...j, status: "OPEN", postedById: admin.id } });
  }

  // Demo investor with two land purchases, payments and valuations, so the portal has something to show
  if (process.env.SEED_DEMO !== "0" && !(await prisma.user.findUnique({ where: { email: "demo.investor@markjob.test" } }))) {
    const { createHolding, applySuccessfulPayment } = await import("../src/services/holdings");
    const demo = await prisma.user.create({
      data: {
        email: "demo.investor@markjob.test",
        phone: "08000000000",
        firstName: "Adaeze",
        lastName: "Okafor",
        kycStatus: "APPROVED",
        referralCode: "ADAEZE24",
        assignedSellerId: demoMarketerId,
        passwordHash: await bcrypt.hash("DemoInvest2026", 11),
      },
    });
    const plans = await prisma.paymentPlan.findMany({ where: { estateId: heirs.id } });
    const outright = plans.find((p) => p.months === 0)!;
    const twelve = plans.find((p) => p.months === 12)!;
    const [p1, p2] = await prisma.plot.findMany({ where: { estateId: heirs.id, status: "AVAILABLE", sizeSqm: { gte: 440, lte: 460 } }, take: 2, orderBy: { number: "asc" } });

    const buy = async (plotId: string, planId: string, ago: number, pays: number) => {
      const h = await createHolding(demo.id, { propertyTypeId: land.id, planId, plotId });
      const start = monthsAgo(ago);
      await prisma.holding.update({ where: { id: h.id }, data: { purchasedAt: start } });
      for (const i of await prisma.instalment.findMany({ where: { holdingId: h.id } })) {
        const d = new Date(start); d.setMonth(d.getMonth() + i.seq);
        await prisma.instalment.update({ where: { id: i.id }, data: { dueDate: d } });
      }
      const lines = await prisma.instalment.findMany({ where: { holdingId: h.id }, orderBy: { seq: "asc" } });
      for (const line of lines.slice(0, pays)) {
        const pay = await prisma.payment.create({ data: { reference: `MJP-DEMO-${h.id.slice(-5)}-${line.seq}`, holdingId: h.id, userId: demo.id, amount: line.amount, provider: "MOCK" } });
        await applySuccessfulPayment(pay.id, { channel: "card" });
        const when = new Date(line.dueDate);
        await prisma.payment.update({ where: { id: pay.id }, data: { paidAt: when, createdAt: when } });
      }
    };
    await buy(p1.id, outright.id, 9, 1);
    await buy(p2.id, twelve.id, 5, 6);

    await prisma.valuation.createMany({
      data: [
        { propertyTypeId: land.id, value: 11000, effectiveDate: monthsAgo(4), note: "DEMO quarterly valuation", createdById: admin.id },
        { propertyTypeId: land.id, value: 12000, effectiveDate: monthsAgo(1), note: "DEMO quarterly valuation", createdById: admin.id },
      ],
    });
    const ms = await prisma.milestone.findMany({ where: { propertyTypeId: land.id }, orderBy: { sortOrder: "asc" } });
    await prisma.milestone.update({ where: { id: ms[0].id }, data: { status: "DONE", completedAt: monthsAgo(6) } });
    await prisma.milestone.update({ where: { id: ms[1].id }, data: { status: "DONE", completedAt: monthsAgo(3) } });
    await prisma.milestone.update({ where: { id: ms[2].id }, data: { status: "IN_PROGRESS" } });
    await prisma.constructionUpdate.create({
      data: { estateId: heirs.id, title: "Road works under way", body: "DEMO update: grading of the estate's main boulevard has started. Photos from site will appear here.", photos: [] },
    });
  }

  console.info("Seed complete.");
  if (!process.env.SEED_ADMIN_PASSWORD) console.info(`Admin login: admin@markjobestate.com / ${adminPassword}  (set SEED_ADMIN_PASSWORD to choose it)`);
}

main().finally(() => prisma.$disconnect());
