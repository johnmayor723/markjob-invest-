export interface PlanInput {
  price: number;
  months: number; // 0 = outright
  depositPercent: number; // e.g. 30
  markupPercent: number; // extra charged for paying over time
}

export interface ScheduleLine {
  seq: number; // 0 = deposit
  label: string;
  amount: number;
  dueInMonths: number;
}

/** Builds a deposit + equal monthly instalments schedule. Rounding remainder goes on the last line. */
export function buildSchedule({ price, months, depositPercent, markupPercent }: PlanInput): { total: number; lines: ScheduleLine[] } {
  if (price <= 0) throw new Error("price must be positive");
  if (months <= 0) return { total: price, lines: [{ seq: 0, label: "Full payment", amount: price, dueInMonths: 0 }] };
  const total = Math.round(price * (1 + markupPercent / 100));
  const deposit = Math.round((total * depositPercent) / 100);
  const rest = total - deposit;
  const each = Math.floor(rest / months);
  const lines: ScheduleLine[] = [{ seq: 0, label: "Initial deposit", amount: deposit, dueInMonths: 0 }];
  for (let i = 1; i <= months; i++) {
    const amount = i === months ? rest - each * (months - 1) : each;
    lines.push({ seq: i, label: `Instalment ${i} of ${months}`, amount, dueInMonths: i });
  }
  return { total, lines };
}

/** Spreads a payment across unpaid instalments in order. Returns per-line amounts applied and any excess. */
export function allocatePayment(
  lines: { id: string; amount: number; paidAmount: number }[],
  payment: number,
): { applied: { id: string; add: number }[]; excess: number } {
  let left = payment;
  const applied: { id: string; add: number }[] = [];
  for (const l of lines) {
    if (left <= 0) break;
    const due = l.amount - l.paidAmount;
    if (due <= 0) continue;
    const add = Math.min(due, left);
    applied.push({ id: l.id, add });
    left -= add;
  }
  return { applied, excess: left };
}
