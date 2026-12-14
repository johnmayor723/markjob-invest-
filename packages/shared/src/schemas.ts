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
