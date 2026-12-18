export const ROLES = ["INVESTOR", "MARKETER", "STAFF", "MANAGER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const KYC_STATUSES = ["NONE", "PENDING", "APPROVED", "REJECTED"] as const;
export type KycStatus = (typeof KYC_STATUSES)[number];

export const HOLDING_STATUSES = ["PENDING_DEPOSIT", "PAYING", "PAID", "ALLOCATED", "CANCELLED"] as const;
export type HoldingStatus = (typeof HOLDING_STATUSES)[number];

export const PAYMENT_STATUSES = ["PENDING", "AWAITING_CONFIRMATION", "SUCCESS", "FAILED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PROPERTY_KINDS = ["LAND", "HOUSE", "APARTMENT", "COMMERCIAL"] as const;
export type PropertyKind = (typeof PROPERTY_KINDS)[number];

export const ESTATE_STATUSES = ["PLANNED", "OFF_PLAN", "UNDER_CONSTRUCTION", "COMPLETED"] as const;
export type EstateStatus = (typeof ESTATE_STATUSES)[number];

export const PLOT_STATUSES = ["AVAILABLE", "RESERVED", "SOLD"] as const;
export type PlotStatus = (typeof PLOT_STATUSES)[number];

export const MILESTONE_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "DONE"] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export const LABELS: Record<string, string> = {
  PENDING_DEPOSIT: "Awaiting deposit",
  PAYING: "Paying",
  PAID: "Fully paid",
  ALLOCATED: "Allocated",
  CANCELLED: "Cancelled",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  VOID: "Void",
  INDEPENDENT: "Independent marketer",
  DRAFT: "Draft",
  OPEN: "Open",
  CLOSED: "Closed",
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  RECEIVED: "Received",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  HIRED: "Hired",
  NOT_RELEASED: "Not released",
  HANDED_OVER: "Handed over",
  REVERSED: "Reversed",
  QUERIED: "Queried",
  AWAITING_MD: "Waiting for MD",
  WITHDRAWN: "Withdrawn",
  NEW_CLIENT: "New client",
  NEW_SALE: "New sale",
  PAYMENT: "Payment received",
  STATUS_CHANGE: "Status change",
  STAFF: "Staff",
  PLANNED: "Planned",
  OFF_PLAN: "Off-plan · selling now",
  UNDER_CONSTRUCTION: "Under construction",
  COMPLETED: "Completed",
  AVAILABLE: "Available",
  RESERVED: "Reserved",
  SOLD: "Sold",
  NONE: "Not started",
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  AWAITING_CONFIRMATION: "Awaiting confirmation",
  SUCCESS: "Successful",
  FAILED: "Failed",
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  DONE: "Done",
};
