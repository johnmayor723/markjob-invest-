export interface User {
  id: string;
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  role: "INVESTOR" | "MARKETER" | "STAFF" | "MANAGER" | "ADMIN";
  kycStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  referralCode: string;
  address: string | null;
  nextOfKinName: string | null;
  nextOfKinPhone: string | null;
  createdAt: string;
}

export interface PropertyType {
  id: string;
  slug: string;
  name: string;
  kind: "LAND" | "HOUSE" | "APARTMENT" | "COMMERCIAL";
  bedrooms: number | null;
  description: string | null;
  image: string | null;
  price: number | null;
  available: boolean;
}

export interface Plan {
  id: string;
  name: string;
  months: number;
  depositPercent: number;
  markupPercent: number;
}

export interface Update {
  id: string;
  title: string;
  body: string;
  photos: string[];
  publishedAt: string;
  estate?: { name: string };
  propertyType?: { name: string } | null;
}

export interface Estate {
  id: string;
  slug: string;
  name: string;
  location: string;
  status: "PLANNED" | "OFF_PLAN" | "UNDER_CONSTRUCTION" | "COMPLETED";
  summary: string;
  description: string;
  sizeAcres: number | null;
  titleDocument: string | null;
  heroImage: string | null;
  gallery: string[];
  amenities: string[];
  tourUrl: string | null;
  brochureUrl: string | null;
  mapQuery: string | null;
  initialDepositFrom: number | null;
  propertyTypes: PropertyType[];
  plans?: Plan[];
  updates?: Update[];
  availablePlots?: number;
}

export interface Instalment {
  id: string;
  seq: number;
  label: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: "DUE" | "PAID";
}

export interface Milestone {
  id: string;
  name: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "DONE";
  completedAt: string | null;
}

export interface HoldingSummary {
  id: string;
  reference: string;
  unitLabel: string;
  status: "PENDING_DEPOSIT" | "PAYING" | "PAID" | "ALLOCATED" | "CANCELLED";
  estate: { id: string; slug: string; name: string; location: string; heroImage: string | null; tourUrl: string | null };
  propertyType: { id: string; name: string; kind: string; image: string | null; bedrooms: number | null };
  plot: { id: string; number: number; sizeSqm: number } | null;
  plan: { id: string; name: string; months: number };
  purchasedAt: string;
  purchasePrice: number;
  totalPayable: number;
  amountPaid: number;
  balance: number;
  paidPercent: number;
  currentValue: number;
  gain: number;
  gainPercent: number;
  nextInstalment: { id: string; label: string; dueDate: string; amount: number } | null;
  instalments: Instalment[];
  milestones: Milestone[];
  valueHistory: { date: string; value: number }[];
}

export interface Payment {
  id: string;
  reference: string;
  amount: number;
  provider: "PAYSTACK" | "MOCK" | "BANK_TRANSFER";
  channel: string | null;
  status: "PENDING" | "AWAITING_CONFIRMATION" | "SUCCESS" | "FAILED";
  bankReference: string | null;
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string;
  holding?: { id: string; unitLabel: string };
  user?: { id: string; firstName: string; lastName: string; email: string };
}

export interface DocumentItem {
  id: string;
  kind: string;
  title: string;
  status: "AVAILABLE" | "AWAITING_FULL_PAYMENT";
  createdAt: string;
  holding?: { id: string; unitLabel: string } | null;
}
