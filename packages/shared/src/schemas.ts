import { z } from "zod";

const emptyToUndef = (v: unknown) => (v === "" || v === null ? undefined : v);
/** Form checkboxes/selects send "true"/"" or "on"; JSON sends booleans. */
export const formBool = z.preprocess((v) => v === true || v === "true" || v === "on", z.boolean());

const phone = z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number");
const password = z.string().min(8, "Use at least 8 characters").max(128);

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, "Required").max(60),
  lastName: z.string().trim().min(1, "Required").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone,
  password,
  referralCode: z.string().trim().max(20).optional().or(z.literal("")),
  /** Sales code of the marketer or staff member who brought this client */
  agentCode: z.string().trim().max(20).optional().or(z.literal("")),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Required"),
});

export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email() });
export const resetSchema = z.object({ token: z.string().min(10), password });

export const profileSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  phone,
  address: z.string().trim().max(300).optional().or(z.literal("")),
  nextOfKinName: z.string().trim().max(120).optional().or(z.literal("")),
  nextOfKinPhone: z.string().trim().max(20).optional().or(z.literal("")),
});

export const kycSchema = z.object({
  idType: z.enum(["NIN", "INTERNATIONAL_PASSPORT", "DRIVERS_LICENCE", "VOTERS_CARD"]),
  idNumber: z.string().trim().min(5).max(30),
  bvnLast4: z.string().trim().regex(/^\d{4}$/).optional().or(z.literal("")),
});

export const leadSchema = z.object({
  name: z.string().trim().min(1, "Required").max(120),
  phone,
  email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
  estateSlug: z.string().max(80).optional().or(z.literal("")),
  source: z.string().max(60).optional(),
});

export const siteVisitSchema = leadSchema.extend({
  preferredDate: z.coerce.date(),
});

export const createHoldingSchema = z.object({
  propertyTypeId: z.string().min(1),
  planId: z.string().min(1),
  plotId: z.string().optional(),
  unitId: z.string().optional(),
});

export const initPaymentSchema = z.object({
  holdingId: z.string().min(1),
  amount: z.coerce.number().int().positive().optional(),
});

export const manualPaymentSchema = z.object({
  holdingId: z.string().min(1),
  amount: z.coerce.number().int().positive(),
  bankReference: z.string().trim().min(3).max(80),
});

export const valuationSchema = z.object({
  propertyTypeId: z.string().min(1),
  value: z.coerce.number().int().positive(),
  effectiveDate: z.coerce.date(),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

export const estateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/),
  location: z.string().trim().min(2).max(200),
  status: z.enum(["PLANNED", "OFF_PLAN", "UNDER_CONSTRUCTION", "COMPLETED"]),
  summary: z.string().trim().max(400),
  description: z.string().trim().max(6000),
  sizeAcres: z.preprocess(emptyToUndef, z.coerce.number().positive().optional()),
  titleDocument: z.string().trim().max(120).optional().or(z.literal("")),
  heroImage: z.string().trim().max(300).optional().or(z.literal("")),
  initialDepositFrom: z.preprocess(emptyToUndef, z.coerce.number().int().positive().optional()),
  published: formBool.optional(),
});

export const updatePostSchema = z.object({
  estateId: z.string().min(1),
  propertyTypeId: z.string().optional().or(z.literal("")),
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(2).max(4000),
});

export const milestoneUpdateSchema = z.object({
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "DONE"]),
});

export const kycReviewSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  note: z.string().trim().max(500).optional(),
});

export const sellerCreateSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().email(),
  phone,
  role: z.enum(["MARKETER", "STAFF", "MANAGER", "ADMIN"]),
  commissionRate: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.coerce.number().min(0).max(50).optional()),
  region: z.string().trim().max(80).optional().or(z.literal("")),
});

export const sellerUpdateSchema = z.object({
  commissionRate: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.coerce.number().min(0).max(50).optional()),
  status: z.enum(["PENDING", "ACTIVE", "SUSPENDED"]).optional(),
  region: z.string().trim().max(80).optional().or(z.literal("")),
  bankName: z.string().trim().max(80).optional().or(z.literal("")),
  accountName: z.string().trim().max(120).optional().or(z.literal("")),
  accountNumber: z.string().trim().regex(/^\d{10}$/, "10-digit NUBAN").optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const marketerApplySchema = registerSchema.omit({ referralCode: true, agentCode: true }).extend({
  region: z.string().trim().max(80).optional().or(z.literal("")),
  experience: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const agentClientSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().email(),
  phone,
});

export const jobSchema = z.object({
  title: z.string().trim().min(3).max(120),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/),
  department: z.string().trim().min(2).max(60),
  location: z.string().trim().min(2).max(120),
  type: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"]),
  summary: z.string().trim().min(10).max(400),
  description: z.string().trim().min(20).max(12000),
  closesAt: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.date().optional()),
  status: z.enum(["DRAFT", "OPEN", "CLOSED"]).default("DRAFT"),
});

export const jobApplicationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  phone,
  location: z.string().trim().max(120).optional().or(z.literal("")),
  linkedin: z.string().trim().url().max(300).optional().or(z.literal("")),
  coverNote: z.string().trim().max(4000).optional().or(z.literal("")),
});

export const onboardingSchema = z.object({
  bankName: z.string().trim().min(2).max(80),
  accountName: z.string().trim().min(2).max(120),
  accountNumber: z.string().trim().regex(/^\d{10}$/, "Enter the 10-digit account number"),
  region: z.string().trim().max(80).optional().or(z.literal("")),
  acceptAgreement: z.preprocess((v) => v === true || v === "true" || v === "on", z.literal(true, { errorMap: () => ({ message: "Please accept the marketer agreement" }) })),
});

export const UNIT_STATUSES = ["NOT_RELEASED", "AVAILABLE", "RESERVED", "SOLD", "ALLOCATED", "HANDED_OVER"] as const;
const optStr = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const money = z.coerce.number().int("Whole naira only").positive("Enter an amount");

/** Requests staff and marketers send for approval */
export const submissionSchemas = {
  NEW_CLIENT: agentClientSchema.extend({ address: optStr(300), note: optStr(1000) }),
  NEW_SALE: z.object({
    clientId: z.string().min(1, "Choose a client"),
    target: z.enum(["UNIT", "PLOT"]),
    unitId: optStr(40),
    plotId: optStr(40),
    planId: z.string().min(1, "Choose a payment plan"),
    /** Agreed price in naira; required for building units, optional for land (defaults to list price) */
    agreedPrice: z.preprocess((v) => (v === "" || v == null ? undefined : v), money.optional()),
    note: optStr(1000),
  }).refine((d) => (d.target === "UNIT" ? !!d.unitId : !!d.plotId), { message: "Choose the unit or plot", path: ["unitId"] })
    .refine((d) => d.target !== "UNIT" || !!d.agreedPrice, { message: "Enter the agreed price", path: ["agreedPrice"] }),
  PAYMENT: z.object({
    holdingId: z.string().min(1, "Choose the purchase"),
    amount: money,
    paidOn: z.coerce.date(),
    method: z.enum(["BANK_TRANSFER", "POS", "CHEQUE", "CASH"]),
    bankReference: optStr(80),
    note: optStr(1000),
  }),
  STATUS_CHANGE: z.object({
    target: z.enum(["UNIT", "PLOT"]),
    unitId: optStr(40),
    plotId: optStr(40),
    toStatus: z.string().min(1, "Choose the new status"),
    reason: z.string().trim().min(5, "Say why").max(1000),
  }).refine((d) => (d.target === "UNIT" ? !!d.unitId : !!d.plotId), { message: "Choose the unit or plot", path: ["unitId"] }),
} as const;
export type SubmissionKind = keyof typeof submissionSchemas;
