export interface Instalment { id: string; seq: number; label: string; dueDate: string; amount: number; paidAmount: number; status: string }
export interface HoldingSummary {
  id: string; reference: string; unitLabel: string; status: string;
  estate: { id: string; slug: string; name: string; location: string; heroImage: string | null };
  propertyType: { id: string; name: string; kind: string };
  plot: { id: string; number: number; sizeSqm: number } | null;
  plan: { name: string; months: number };
  purchasedAt: string; purchasePrice: number; totalPayable: number; amountPaid: number; balance: number; paidPercent: number;
  currentValue: number; gain: number; gainPercent: number;
  nextInstalment: { id: string; label: string; dueDate: string; amount: number } | null;
  instalments: Instalment[];
}
export interface Portfolio {
  totals: { invested: number; currentValue: number; paid: number; balance: number; gain: number; gainPercent: number };
  nextPayment: { holdingId: string; unitLabel: string; label: string; dueDate: string; amount: number } | null;
  holdings: HoldingSummary[];
}
export interface Payment { id: string; reference: string; amount: number; status: string; provider: string; channel: string | null; paidAt: string | null; createdAt: string; holding?: { id: string; unitLabel: string } }
export interface Doc { id: string; title: string; kind: string; status: string; createdAt: string; hasFile?: boolean; holding?: { id: string; unitLabel: string } | null }
export interface Estate { id: string; slug: string; name: string; location: string; summary: string; status: string; heroImage: string | null; availablePlots?: number; propertyTypes?: { id: string; name: string; kind: string }[] }
export interface PropertyType { id: string; slug: string; name: string; kind: string; bedrooms: number | null; description: string | null; price: number | null; image: string | null }
export interface Plan { id: string; name: string; months: number; depositPercent: number; markupPercent: number }
