import { formatNaira } from "@markjob/shared";

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function page(title: string, body: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font-family:Inter,Arial,sans-serif;color:#10201a;max-width:720px;margin:40px auto;padding:0 24px;line-height:1.6}
h1{color:#0d2e22;font-size:26px}table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left}
.muted{color:#55645c;font-size:13px}.brand{font-weight:800;letter-spacing:.02em;color:#0d2e22}.brand span{color:#139273}
@media print{.noprint{display:none}}</style></head><body>
<p class="brand">MARK<span>JOB</span> REAL ESTATE LTD</p>${body}
<p class="muted">Markjob Real Estate Ltd · RC 1231561 · 21A Ogunsiji Street, off Afolabi Aina Street, Allen Avenue, Ikeja, Lagos</p>
<p class="noprint"><button onclick="print()">Print or save as PDF</button></p></body></html>`;
}

interface DocCtx {
  kind: string;
  title: string;
  createdAt: Date;
  user: { firstName: string; lastName: string; email: string; phone: string; address: string | null };
  holding: { reference: string; unitLabel: string; purchasePrice: number; totalPayable: number; amountPaid: number; plan: { name: string }; instalments: { label: string; dueDate: Date; amount: number }[] } | null;
  payment?: { reference: string; amount: number; paidAt: Date | null; provider: string; channel: string | null } | null;
}

/** Renders system documents that have no uploaded file (offer letter, contract summary, receipts). */
export function renderDocument(d: DocCtx) {
  const name = `${d.user.firstName} ${d.user.lastName}`;
  const date = d.createdAt.toLocaleDateString("en-NG", { dateStyle: "long" });
  if (d.kind === "RECEIPT" && d.payment && d.holding) {
    return page(d.title, `<h1>Payment receipt</h1><p class="muted">${esc(d.payment.reference)} · ${esc(d.payment.paidAt?.toLocaleString("en-NG"))}</p>
<table><tr><th>Received from</th><td>${esc(name)}</td></tr><tr><th>Property</th><td>${esc(d.holding.unitLabel)}</td></tr>
<tr><th>Amount</th><td><strong>${formatNaira(d.payment.amount)}</strong></td></tr><tr><th>Method</th><td>${esc(d.payment.provider)} ${esc(d.payment.channel ?? "")}</td></tr>
<tr><th>Total paid to date</th><td>${formatNaira(d.holding.amountPaid)} of ${formatNaira(d.holding.totalPayable)}</td></tr></table>`);
  }
  if (d.holding && (d.kind === "OFFER_LETTER" || d.kind === "CONTRACT")) {
    const rows = d.holding.instalments.map((i) => `<tr><td>${esc(i.label)}</td><td>${i.dueDate.toLocaleDateString("en-NG", { dateStyle: "medium" })}</td><td>${formatNaira(i.amount)}</td></tr>`).join("");
    return page(d.title, `<h1>${esc(d.title)}</h1><p class="muted">Ref ${esc(d.holding.reference)} · ${date}</p>
<p>Dear ${esc(name)},</p><p>We are pleased to offer you <strong>${esc(d.holding.unitLabel)}</strong> at a price of <strong>${formatNaira(d.holding.purchasePrice)}</strong> on the <strong>${esc(d.holding.plan.name)}</strong> plan, for a total payable of ${formatNaira(d.holding.totalPayable)}.</p>
<table><tr><th>Payment</th><th>Due</th><th>Amount</th></tr>${rows}</table>
<p class="muted">[LEGAL TERMS TO BE SUPPLIED BY MARKJOB'S SOLICITORS]</p>`);
  }
  return page(d.title, `<h1>${esc(d.title)}</h1><p>This document will be uploaded by Markjob.</p>`);
}
