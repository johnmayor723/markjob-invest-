import type { Prisma, Submission, SubmissionType, UnitStatus, PlotStatus } from "@prisma/client";
import { can, formatNaira, submissionSchemas, UNIT_STATUSES } from "@markjob/shared";
import { prisma } from "../db";
import { HttpError, badRequest, notFound } from "../lib/http";
import { makeReference } from "../lib/tokens";
import { sendMail } from "../lib/mailer";
import { config } from "../config";
import { createInvitedUser } from "./accounts";
import { applySuccessfulPayment, cancelHolding, createHolding, reversePayment } from "./holdings";
import { logPlotEvent } from "./plots";
import { logUnitEvent, unitInclude, unitName } from "./assets";

type Actor = { userId: string; role: string };
type Data = Record<string, unknown>;

const PLOT_STATUSES = ["AVAILABLE", "RESERVED", "SOLD"];

/* Notifications */
/** Notifies people about a request; back-office staff get the approvals link, sellers their own requests page. */
export async function notify(userIds: string[], submissionId: string, n: { title: string; body?: string }, email = false) {
  const ids = [...new Set(userIds)].filter(Boolean);
  if (!ids.length) return;
  const users = await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true, role: true } });
  const linkFor = (role: string) => (can(role, "approvals.decide") || can(role, "approvals.md") ? `/admin/approvals/${submissionId}` : `/agent/requests/${submissionId}`);
  await prisma.notification.createMany({ data: users.map((u) => ({ userId: u.id, title: n.title, body: n.body, link: linkFor(u.role) })) });
  if (email) for (const u of users) await sendMail(u.email, n.title, `${n.body ?? ""}\n\nOpen: ${config.webUrl}${linkFor(u.role)}`);
}
const usersWithRole = async (roles: ("ADMIN" | "MANAGER")[]) =>
  (await prisma.user.findMany({ where: { role: { in: roles }, disabledAt: null }, select: { id: true } })).map((u) => u.id);
const mds = () => usersWithRole(["ADMIN"]);
/** Managers approve requests; if there are none yet, the MD does. */
const managers = async () => {
  const m = await usersWithRole(["MANAGER"]);
  return m.length ? m : mds();
};

/* Describing a submission in one line */
export async function describe(s: Pick<Submission, "type" | "data" | "amount" | "clientId" | "unitId" | "plotId" | "holdingId">) {
  const d = s.data as Data;
  const client = s.clientId ? await prisma.user.findUnique({ where: { id: s.clientId }, select: { firstName: true, lastName: true } }) : null;
  const who = client ? `${client.firstName} ${client.lastName}` : `${d.firstName ?? ""} ${d.lastName ?? ""}`.trim();
  const unit = s.unitId ? await prisma.unit.findUnique({ where: { id: s.unitId }, include: unitInclude }) : null;
  const plot = s.plotId ? await prisma.plot.findUnique({ where: { id: s.plotId }, select: { number: true } }) : null;
  const what = unit ? unitName(unit) : plot ? `Plot ${plot.number}` : "";
  switch (s.type) {
    case "NEW_CLIENT": return `New client: ${who}`;
    case "NEW_SALE": return `New sale: ${what} to ${who}${d.agreedPrice ? ` at ${formatNaira(Number(d.agreedPrice))}` : ""}`;
    case "PAYMENT": return `Payment of ${formatNaira(s.amount ?? 0)} from ${who}`;
    case "STATUS_CHANGE": return `Status change: ${what} to ${String(d.toStatus).replace(/_/g, " ").toLowerCase()}`;
  }
}

/* Checking a request when it is sent (and again when it is approved) */
async function validate(type: SubmissionType, raw: unknown, actor: Actor, hasProof: boolean, ignoreId?: string) {
  const schema = submissionSchemas[type];
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new HttpError(422, "Please check the form", parsed.error.flatten().fieldErrors as Record<string, string[]>);
  const d = parsed.data as Data;
  const seesAll = can(actor.role, "clients.view_all");
  const link: Partial<Pick<Submission, "clientId" | "holdingId" | "unitId" | "plotId" | "amount">> = {};

  if (type === "NEW_CLIENT") {
    const email = String(d.email);
    if (await prisma.user.findUnique({ where: { email } })) throw new HttpError(409, "This person already has a Markjob account", { email: ["Already registered"] });
    const dup = await prisma.submission.findFirst({ where: { type: "NEW_CLIENT", status: { in: ["PENDING", "QUERIED"] }, id: ignoreId ? { not: ignoreId } : undefined, data: { path: ["email"], equals: email } } });
    if (dup) throw new HttpError(409, `This client is already waiting for approval (${dup.reference})`, { email: ["Already submitted"] });
  }

  if (type === "NEW_SALE") {
    const client = await prisma.user.findUnique({ where: { id: String(d.clientId) } });
    if (!client || client.role !== "INVESTOR" || client.disabledAt) throw badRequest("Choose one of your clients");
    if (!seesAll && client.assignedSellerId !== actor.userId) throw new HttpError(403, "You can only record sales for your own clients");
    link.clientId = client.id;
    if (d.target === "UNIT") {
      const u = await prisma.unit.findUnique({ where: { id: String(d.unitId) }, include: unitInclude });
      if (!u) throw notFound("Unit not found");
      if (u.status !== "AVAILABLE") throw new HttpError(409, `${unitName(u)} isn't available`);
      if (!u.block.assetType.propertyTypeId) throw badRequest("This building type isn't set up for sale yet. Ask an admin.");
      link.unitId = u.id;
      link.amount = Number(d.agreedPrice);
      const plan = await prisma.paymentPlan.findFirst({ where: { id: String(d.planId), estateId: u.estateId } });
      if (!plan) throw badRequest("Choose a payment plan for this estate");
    } else {
      const p = await prisma.plot.findUnique({ where: { id: String(d.plotId) } });
      if (!p) throw notFound("Plot not found");
      if (p.status !== "AVAILABLE") throw new HttpError(409, `Plot ${p.number} isn't available`);
      link.plotId = p.id;
      const plan = await prisma.paymentPlan.findFirst({ where: { id: String(d.planId), estateId: p.estateId } });
      if (!plan) throw badRequest("Choose a payment plan for this estate");
      if (d.agreedPrice) link.amount = Number(d.agreedPrice);
    }
  }

  if (type === "PAYMENT") {
    const h = await prisma.holding.findUnique({ where: { id: String(d.holdingId) }, include: { user: true } });
    if (!h || h.status === "CANCELLED") throw badRequest("Choose an active purchase");
    if (!seesAll && h.soldById !== actor.userId && h.user.assignedSellerId !== actor.userId) throw new HttpError(403, "You can only record payments for your own clients");
    const amount = Number(d.amount);
    if (amount > h.totalPayable - h.amountPaid) throw new HttpError(422, `That's more than the balance of ${formatNaira(h.totalPayable - h.amountPaid)}`, { amount: ["More than the balance"] });
    if (d.method !== "CASH" && !hasProof) throw new HttpError(422, "Attach the payment proof (transfer receipt, POS slip or cheque)", { proof: ["Required"] });
    if (new Date(String(d.paidOn)) > new Date()) throw new HttpError(422, "The payment date can't be in the future", { paidOn: ["In the future"] });
    Object.assign(link, { holdingId: h.id, clientId: h.userId, amount, unitId: h.unitId, plotId: h.plotId });
  }

  if (type === "STATUS_CHANGE") {
    if (d.target === "UNIT") {
      if (!(UNIT_STATUSES as readonly string[]).includes(String(d.toStatus))) throw badRequest("Choose a valid status");
      const u = await prisma.unit.findUnique({ where: { id: String(d.unitId) } });
      if (!u) throw notFound("Unit not found");
      if (u.status === d.toStatus) throw badRequest("The unit already has that status");
      link.unitId = u.id;
    } else {
      if (!PLOT_STATUSES.includes(String(d.toStatus))) throw badRequest("Choose a valid status");
      const p = await prisma.plot.findUnique({ where: { id: String(d.plotId) } });
      if (!p) throw notFound("Plot not found");
      if (p.status === d.toStatus) throw badRequest("The plot already has that status");
      link.plotId = p.id;
    }
  }
  return { data: d, link };
}

export async function createSubmission(actor: Actor, type: SubmissionType, raw: unknown, proofFile?: string) {
  const { data, link } = await validate(type, raw, actor, Boolean(proofFile));
  const s = await prisma.submission.create({
    data: { reference: makeReference("REQ"), type, data: data as Prisma.InputJsonValue, proofFile, submittedById: actor.userId, ...link, notes: { create: { authorId: actor.userId, action: "SUBMITTED", body: (data.note as string) || null } } },
  });
  await notify(await managers(), s.id, { title: `New request to approve: ${await describe(s)}`, body: s.reference });
  return s;
}

export async function resubmit(id: string, actor: Actor, raw: unknown, proofFile?: string) {
  const s = await prisma.submission.findUnique({ where: { id } });
  if (!s || s.submittedById !== actor.userId) throw notFound();
  if (s.status !== "QUERIED") throw badRequest("Only a queried request can be sent again");
  const { data, link } = await validate(s.type, raw, actor, Boolean(proofFile ?? s.proofFile), s.id);
  const updated = await prisma.submission.update({
    where: { id },
    data: { data: data as Prisma.InputJsonValue, status: "PENDING", proofFile: proofFile ?? s.proofFile, ...link, notes: { create: { authorId: actor.userId, action: "RESUBMITTED", body: (data.note as string) || null } } },
  });
  await notify(s.managerId ? [s.managerId] : await managers(), s.id, { title: `Request answered: ${await describe(updated)}`, body: s.reference });
  return updated;
}

/* Making it happen */
async function apply(s: Submission, approverId: string): Promise<Record<string, unknown>> {
  const d = s.data as Data;
  const seller = await prisma.sellerProfile.findUnique({ where: { userId: s.submittedById } });
  const sellerId = seller?.status === "ACTIVE" ? s.submittedById : null;

  if (s.type === "NEW_CLIENT") {
    if (await prisma.user.findUnique({ where: { email: String(d.email) } })) throw new HttpError(409, "Someone has registered with this email since the request was sent");
    const { user, link } = await createInvitedUser(
      { firstName: String(d.firstName), lastName: String(d.lastName), email: String(d.email), phone: String(d.phone), role: "INVESTOR", assignedSellerId: sellerId ?? undefined },
      "Markjob Real Estate",
    );
    if (d.address) await prisma.user.update({ where: { id: user.id }, data: { address: String(d.address) } });
    await prisma.submission.update({ where: { id: s.id }, data: { clientId: user.id } });
    return { userId: user.id, setPasswordLink: link };
  }

  if (s.type === "NEW_SALE") {
    let propertyTypeId: string;
    if (s.unitId) {
      const u = await prisma.unit.findUniqueOrThrow({ where: { id: s.unitId }, include: unitInclude });
      propertyTypeId = u.block.assetType.propertyTypeId!;
    } else {
      const p = await prisma.plot.findUniqueOrThrow({ where: { id: s.plotId! } });
      const land = await prisma.propertyType.findFirst({ where: { estateId: p.estateId, kind: "LAND" }, orderBy: { sortOrder: "asc" } });
      if (!land) throw badRequest("This estate has no land product set up");
      propertyTypeId = land.id;
    }
    const h = await createHolding(s.clientId!, { propertyTypeId, planId: String(d.planId), plotId: s.plotId ?? undefined, unitId: s.unitId ?? undefined }, approverId, {
      price: d.agreedPrice ? Number(d.agreedPrice) : undefined,
      soldById: sellerId,
    });
    await prisma.submission.update({ where: { id: s.id }, data: { holdingId: h.id } });
    return { holdingId: h.id, reference: h.reference };
  }

  if (s.type === "PAYMENT") {
    const h = await prisma.holding.findUniqueOrThrow({ where: { id: s.holdingId! } });
    if (h.status === "CANCELLED") throw badRequest("This purchase has been cancelled");
    if (s.amount! > h.totalPayable - h.amountPaid) throw badRequest(`That's more than the balance of ${formatNaira(h.totalPayable - h.amountPaid)}`);
    const pay = await prisma.payment.create({
      data: {
        reference: makeReference("MJP"), holdingId: h.id, userId: h.userId, amount: s.amount!, provider: "BANK_TRANSFER",
        channel: String(d.method).toLowerCase(), bankReference: (d.bankReference as string) || null, proofFile: s.proofFile, status: "AWAITING_CONFIRMATION",
      },
    });
    await applySuccessfulPayment(pay.id, { confirmedBy: { connect: { id: approverId } }, paidAt: new Date(String(d.paidOn)) });
    return { paymentId: pay.id, reference: pay.reference };
  }

  // STATUS_CHANGE: applied only once the MD approves
  const to = String(d.toStatus);
  if (s.unitId) {
    const u = await prisma.unit.findUniqueOrThrow({ where: { id: s.unitId }, include: { holdings: { where: { status: { not: "CANCELLED" } } } } });
    if (to === "AVAILABLE" && u.holdings.length) throw badRequest("This unit has an active purchase. Cancel the purchase instead.");
    await prisma.$transaction(async (tx) => {
      await tx.unit.update({ where: { id: u.id }, data: { status: to as UnitStatus } });
      await logUnitEvent(tx, { unitId: u.id, type: "STATUS_CHANGED", fromStatus: u.status, toStatus: to as UnitStatus, actorId: approverId, note: `${String(d.reason)} (${s.reference})` });
    });
    return { fromStatus: u.status };
  }
  const p = await prisma.plot.findUniqueOrThrow({ where: { id: s.plotId! }, include: { holdings: { where: { status: { not: "CANCELLED" } } } } });
  if (to === "AVAILABLE" && p.holdings.length) throw badRequest("This plot has an active purchase. Cancel the purchase instead.");
  await prisma.$transaction(async (tx) => {
    await tx.plot.update({ where: { id: p.id }, data: { status: to as PlotStatus } });
    await logPlotEvent(tx, { plotId: p.id, type: "STATUS_CHANGED", fromStatus: p.status, toStatus: to as PlotStatus, actorId: approverId, note: `${String(d.reason)} (${s.reference})` });
  });
  return { fromStatus: p.status };
}

async function reverse(s: Submission, mdId: string, reason: string) {
  const r = (s.result ?? {}) as Data;
  if (s.type === "NEW_CLIENT") {
    const id = String(r.userId);
    const active = await prisma.holding.count({ where: { userId: id, status: { not: "CANCELLED" } } });
    if (active) throw badRequest("This client has purchases. Reverse those first.");
    await prisma.user.update({ where: { id }, data: { disabledAt: new Date() } });
    await prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
  } else if (s.type === "NEW_SALE") {
    const h = await prisma.holding.findUniqueOrThrow({ where: { id: String(r.holdingId) } });
    if (h.status === "CANCELLED") return;
    if (h.amountPaid > 0) throw badRequest("This sale has confirmed payments. Reverse the payments first.");
    await cancelHolding(h.id, mdId);
  } else if (s.type === "PAYMENT") {
    await reversePayment(String(r.paymentId), mdId, reason);
  } else {
    const d = s.data as Data;
    const from = String(r.fromStatus);
    if (s.unitId) {
      const u = await prisma.unit.findUniqueOrThrow({ where: { id: s.unitId } });
      if (u.status !== d.toStatus) throw badRequest("The status has changed again since; change it directly instead");
      await prisma.$transaction(async (tx) => {
        await tx.unit.update({ where: { id: u.id }, data: { status: from as UnitStatus } });
        await logUnitEvent(tx, { unitId: u.id, type: "STATUS_CHANGED", fromStatus: u.status, toStatus: from as UnitStatus, actorId: mdId, note: `Reversed ${s.reference}: ${reason}` });
      });
    } else {
      const p = await prisma.plot.findUniqueOrThrow({ where: { id: s.plotId! } });
      if (p.status !== d.toStatus) throw badRequest("The status has changed again since; change it directly instead");
      await prisma.$transaction(async (tx) => {
        await tx.plot.update({ where: { id: p.id }, data: { status: from as PlotStatus } });
        await logPlotEvent(tx, { plotId: p.id, type: "STATUS_CHANGED", fromStatus: p.status, toStatus: from as PlotStatus, actorId: mdId, note: `Reversed ${s.reference}: ${reason}` });
      });
    }
  }
}

/* Manager decisions */
export async function managerDecide(id: string, actor: Actor, action: "APPROVE" | "REJECT" | "QUERY", note?: string) {
  const s = await prisma.submission.findUnique({ where: { id } });
  if (!s) throw notFound();
  if (s.status !== "PENDING") throw badRequest("This request isn't waiting for a decision");
  if (s.submittedById === actor.userId && actor.role !== "ADMIN") throw new HttpError(403, "Another manager must approve your own request");
  if (action !== "APPROVE" && !note?.trim()) throw new HttpError(422, "Add a note saying why", { note: ["Required"] });
  const title = await describe(s);
  const base = { managerId: actor.userId, decidedAt: new Date() };

  if (action === "REJECT" || action === "QUERY") {
    await prisma.submission.update({ where: { id }, data: { ...base, status: action === "REJECT" ? "REJECTED" : "QUERIED", notes: { create: { authorId: actor.userId, action: action === "REJECT" ? "REJECTED" : "QUERIED", body: note } } } });
    await notify([s.submittedById], s.id, { title: `${action === "REJECT" ? "Rejected" : "Query on"}: ${title}`, body: note });
    return { status: action === "REJECT" ? "REJECTED" : "QUERIED" };
  }

  if (s.type === "STATUS_CHANGE" && actor.role !== "ADMIN") {
    await prisma.submission.update({ where: { id }, data: { ...base, status: "AWAITING_MD", notes: { create: { authorId: actor.userId, action: "APPROVED", body: note || "Recommended to the MD" } } } });
    await notify(await mds(), s.id, { title: `Status change needs your approval: ${title}`, body: s.reference }, true);
    await notify([s.submittedById], s.id, { title: `Manager approved, now with the MD: ${title}` });
    return { status: "AWAITING_MD" };
  }

  // Re-check against the current state: a unit may have been sold since the request was sent
  await validate(s.type, s.data, { userId: s.submittedById, role: (await prisma.user.findUniqueOrThrow({ where: { id: s.submittedById } })).role }, Boolean(s.proofFile), s.id).catch((e) => {
    throw e instanceof HttpError ? new HttpError(e.status === 422 ? 409 : e.status, `Can't approve: ${e.message}`) : e;
  });
  const result = await apply(s, actor.userId);
  const { setPasswordLink, ...stored } = result;
  const md = actor.role === "ADMIN";
  await prisma.submission.update({
    where: { id },
    data: { ...base, status: "APPROVED", result: stored as Prisma.InputJsonValue, ...(md ? { mdId: actor.userId, mdReviewedAt: new Date() } : {}), notes: { create: { authorId: actor.userId, action: "APPROVED", body: note || null } } },
  });
  await notify([s.submittedById], s.id, { title: `Approved: ${title}` });
  if (!md) await notify(await mds(), s.id, { title: `Approved by manager: ${title}`, body: `${s.reference}. Review, query or reverse it.` }, true);
  return { status: "APPROVED", setPasswordLink };
}

/* MD review */
export async function mdAct(id: string, actor: Actor, action: "REVIEW" | "QUERY" | "REVERSE" | "APPROVE" | "REJECT", note?: string) {
  const s = await prisma.submission.findUnique({ where: { id } });
  if (!s) throw notFound();
  if (action !== "REVIEW" && action !== "APPROVE" && !note?.trim()) throw new HttpError(422, "Add a note saying why", { note: ["Required"] });
  const title = await describe(s);
  const people = [s.submittedById, s.managerId].filter(Boolean) as string[];
  const now = new Date();

  if (s.status === "AWAITING_MD") {
    if (action === "APPROVE") {
      const result = await apply(s, actor.userId);
      await prisma.submission.update({ where: { id }, data: { status: "APPROVED", result: result as Prisma.InputJsonValue, mdId: actor.userId, mdReviewedAt: now, mdQueried: false, notes: { create: { authorId: actor.userId, action: "MD_APPROVED", body: note || null } } } });
      await notify(people, s.id, { title: `MD approved: ${title}` });
      return { status: "APPROVED" };
    }
    if (action === "REJECT") {
      await prisma.submission.update({ where: { id }, data: { status: "REJECTED", mdId: actor.userId, mdReviewedAt: now, notes: { create: { authorId: actor.userId, action: "MD_REJECTED", body: note } } } });
      await notify(people, s.id, { title: `MD rejected: ${title}`, body: note });
      return { status: "REJECTED" };
    }
    if (action === "QUERY") {
      await prisma.submission.update({ where: { id }, data: { mdQueried: true, notes: { create: { authorId: actor.userId, action: "MD_QUERIED", body: note } } } });
      await notify(people, s.id, { title: `MD query: ${title}`, body: note });
      return { status: s.status };
    }
    throw badRequest("Approve, reject or query this status change");
  }

  if (s.status !== "APPROVED") throw badRequest("Only approved transactions can be reviewed");
  if (action === "REVIEW") {
    await prisma.submission.update({ where: { id }, data: { mdId: actor.userId, mdReviewedAt: now, mdQueried: false, notes: { create: { authorId: actor.userId, action: "MD_REVIEWED", body: note || null } } } });
    return { status: "APPROVED" };
  }
  if (action === "QUERY") {
    await prisma.submission.update({ where: { id }, data: { mdId: actor.userId, mdQueried: true, notes: { create: { authorId: actor.userId, action: "MD_QUERIED", body: note } } } });
    await notify(people, s.id, { title: `MD query: ${title}`, body: note });
    return { status: "APPROVED" };
  }
  if (action === "REVERSE") {
    await reverse(s, actor.userId, note!);
    await prisma.submission.update({ where: { id }, data: { status: "REVERSED", reversedAt: now, mdId: actor.userId, mdReviewedAt: now, notes: { create: { authorId: actor.userId, action: "REVERSED", body: note } } } });
    await notify(people, s.id, { title: `Reversed by the MD: ${title}`, body: note });
    return { status: "REVERSED" };
  }
  throw badRequest("Mark reviewed, query or reverse this transaction");
}

export async function comment(id: string, actor: Actor, body: string) {
  const s = await prisma.submission.findUnique({ where: { id } });
  if (!s) throw notFound();
  await prisma.submissionNote.create({ data: { submissionId: id, authorId: actor.userId, action: "COMMENT", body } });
  const others = [s.submittedById, s.managerId, s.mdId].filter((x): x is string => Boolean(x) && x !== actor.userId);
  if (s.mdQueried && !s.mdId) others.push(...(await mds()));
  await notify(others, s.id, { title: `New comment on ${s.reference}`, body });
}
