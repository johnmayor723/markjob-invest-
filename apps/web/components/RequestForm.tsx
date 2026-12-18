"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { formatNaira, UNIT_STATUSES, LABELS } from "@markjob/shared";
import { call } from "@/lib/client";
import { METHODS, REQUEST_TYPES, type RequestOptions } from "@/lib/requests";

type Init = Record<string, string | number | null | undefined>;

/** One form for the four kinds of request. Sends multipart so a payment proof can ride along. */
export function RequestForm({ options, type: initialType, initial, resubmitId, lockType }: { options: RequestOptions; type?: string; initial?: Init; resubmitId?: string; lockType?: boolean }) {
  const router = useRouter();
  const [type, setType] = useState(initialType ?? "NEW_SALE");
  const [target, setTarget] = useState(String(initial?.target ?? "UNIT"));
  const [estateId, setEstateId] = useState(options.estates[0]?.id ?? "");
  const [holdingId, setHoldingId] = useState(String(initial?.holdingId ?? ""));
  const [method, setMethod] = useState(String(initial?.method ?? "BANK_TRANSFER"));
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [err, setErr] = useState("");
  const estate = options.estates.find((e) => e.id === estateId);
  const v = (k: string) => (initial?.[k] == null ? undefined : String(initial[k]));
  const fe = (k: string) => (errors[k]?.[0] ? <span className="error-text">{errors[k][0]}</span> : null);
  const holding = options.holdings.find((h) => h.id === holdingId);
  // Units grouped by block for the picker
  const blocks = useMemo(() => {
    const m = new Map<string, { id: string; label: string; status: string }[]>();
    for (const u of estate?.units ?? []) {
      const block = u.label.split(" – ")[0];
      if (!m.has(block)) m.set(block, []);
      m.get(block)!.push(u);
    }
    return [...m.entries()];
  }, [estate]);

  return (
    <form className="flex flex-col gap-5" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setErrors({}); setErr("");
      const fd = new FormData(e.currentTarget);
      fd.set("type", type);
      const file = fd.get("proof");
      if (file instanceof File && file.size === 0) fd.delete("proof");
      try {
        const r = await call<{ id: string }>(resubmitId ? `/v1/requests/${resubmitId}` : "/v1/requests", { method: resubmitId ? "PUT" : "POST", form: fd });
        router.push(`/agent/requests/${r.id}?sent=1`);
        router.refresh();
      } catch (x) {
        const er = x as Error & { details?: Record<string, string[]> };
        setErrors(er.details ?? {}); setErr(er.message);
        setBusy(false);
      }
    }}>
      {!lockType && (
        <fieldset>
          <legend className="mb-2 font-semibold">What are you recording?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {REQUEST_TYPES.map(([k, label, hint]) => (
              <label key={k} className={`flex cursor-pointer gap-3 rounded-2xl border p-4 ${type === k ? "border-teal bg-mint" : "border-line bg-white"}`}>
                <input type="radio" name="_type" value={k} checked={type === k} onChange={() => setType(k)} className="mt-1 h-4 w-4 accent-[#0d6b52]" />
                <span><span className="block font-semibold">{label}</span><span className="text-sm text-muted">{hint}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {type === "NEW_CLIENT" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field">First name<input name="firstName" required defaultValue={v("firstName")} className="input" />{fe("firstName")}</label>
          <label className="field">Last name<input name="lastName" required defaultValue={v("lastName")} className="input" />{fe("lastName")}</label>
          <label className="field">Email<input name="email" type="email" required defaultValue={v("email")} className="input" />{fe("email")}</label>
          <label className="field">Phone<input name="phone" type="tel" required defaultValue={v("phone")} className="input" />{fe("phone")}</label>
          <label className="field sm:col-span-2">Address (optional)<input name="address" defaultValue={v("address")} className="input" /></label>
        </div>
      )}

      {(type === "NEW_SALE" || type === "STATUS_CHANGE") && (
        <div className="grid gap-4 sm:grid-cols-2">
          {options.estates.length > 1 && (
            <label className="field">Estate<select className="input" value={estateId} onChange={(e) => setEstateId(e.target.value)}>{options.estates.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          )}
          <label className="field">Building unit or land plot?
            <select name="target" className="input" value={target} onChange={(e) => setTarget(e.target.value)}><option value="UNIT">Building unit (flat, house, villa)</option><option value="PLOT">Land plot</option></select>
          </label>
          {target === "UNIT" ? (
            <label className="field sm:col-span-2">Unit
              <select name="unitId" required defaultValue={v("unitId") ?? ""} className="input">
                <option value="" disabled>Choose a unit</option>
                {blocks.map(([b, us]) => (
                  <optgroup key={b} label={b}>
                    {us.filter((u) => type === "STATUS_CHANGE" || u.status === "AVAILABLE" || u.id === v("unitId")).map((u) => <option key={u.id} value={u.id}>{u.label}{type === "STATUS_CHANGE" ? ` (${LABELS[u.status] ?? u.status})` : ""}</option>)}
                  </optgroup>
                ))}
              </select>{fe("unitId")}
            </label>
          ) : (
            <label className="field sm:col-span-2">Plot
              <select name="plotId" required defaultValue={v("plotId") ?? ""} className="input">
                <option value="" disabled>Choose a plot</option>
                {estate?.plots.map((p) => <option key={p.id} value={p.id}>Plot {p.number} · {p.sizeSqm} m²</option>)}
              </select>{fe("plotId")}
              {type === "STATUS_CHANGE" && <span className="text-sm font-normal text-muted">Only plots on sale are listed. For others, ask the MD.</span>}
            </label>
          )}
        </div>
      )}

      {type === "NEW_SALE" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field">Client
            <select name="clientId" required defaultValue={v("clientId") ?? ""} className="input">
              <option value="" disabled>Choose a client</option>
              {options.clients.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName} · {c.email}</option>)}
            </select>{fe("clientId")}
            {options.clients.length === 0 && <span className="text-sm font-normal text-muted">No clients yet. Send a “New client” request first.</span>}
          </label>
          <label className="field">Payment plan
            <select name="planId" required defaultValue={v("planId") ?? ""} className="input">
              <option value="" disabled>Choose a plan</option>
              {estate?.plans.map((p) => <option key={p.id} value={p.id}>{p.name}{p.months ? ` · ${p.depositPercent}% deposit` : ""}</option>)}
            </select>{fe("planId")}
          </label>
          <label className="field">Agreed price (₦){target === "PLOT" ? " — optional, list price if empty" : ""}
            <input name="agreedPrice" inputMode="numeric" pattern="[0-9]*" required={target === "UNIT"} defaultValue={v("agreedPrice")} className="input" placeholder="e.g. 42000000" />{fe("agreedPrice")}
          </label>
        </div>
      )}

      {type === "PAYMENT" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field sm:col-span-2">Purchase
            <select name="holdingId" required value={holdingId} onChange={(e) => setHoldingId(e.target.value)} className="input">
              <option value="" disabled>Choose the client&apos;s purchase</option>
              {options.holdings.map((h) => <option key={h.id} value={h.id}>{h.user.firstName} {h.user.lastName} · {h.unitLabel} · balance {formatNaira(h.balance)}</option>)}
            </select>{fe("holdingId")}
          </label>
          <label className="field">Amount paid (₦)<input name="amount" required inputMode="numeric" pattern="[0-9]*" defaultValue={v("amount")} className="input" />{fe("amount")}
            {holding && <span className="text-sm font-normal text-muted">Balance: {formatNaira(holding.balance)}</span>}
          </label>
          <label className="field">Date paid<input name="paidOn" type="date" required defaultValue={v("paidOn")?.slice(0, 10)} className="input" />{fe("paidOn")}</label>
          <label className="field">How it was paid<select name="method" value={method} onChange={(e) => setMethod(e.target.value)} className="input">{METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="field">Bank or POS reference<input name="bankReference" defaultValue={v("bankReference")} className="input" /></label>
          <label className="field sm:col-span-2">Proof of payment{method === "CASH" ? " (optional for cash)" : ""}
            <input name="proof" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" required={method !== "CASH" && !resubmitId} className="text-sm font-normal" />
            <span className="text-sm font-normal text-muted">Transfer receipt, POS slip or cheque. PDF or photo, up to 8 MB.{resubmitId ? " Leave empty to keep the one already sent." : ""}</span>{fe("proof")}
          </label>
          <p className="text-sm text-muted sm:col-span-2">Clients always pay Markjob&apos;s account directly. Never collect cash for Markjob yourself.</p>
        </div>
      )}

      {type === "STATUS_CHANGE" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field">New status
            <select name="toStatus" required defaultValue={v("toStatus") ?? ""} className="input">
              <option value="" disabled>Choose</option>
              {(target === "UNIT" ? UNIT_STATUSES : (["AVAILABLE", "RESERVED", "SOLD"] as const)).map((s) => <option key={s} value={s}>{LABELS[s] ?? s}</option>)}
            </select>{fe("toStatus")}
          </label>
          <label className="field sm:col-span-2">Reason<textarea name="reason" required rows={3} defaultValue={v("reason")} className="input" />{fe("reason")}</label>
          <p className="text-sm text-muted sm:col-span-2">A manager checks this first, then the MD approves it. Only the MD can change a status.</p>
        </div>
      )}

      {type !== "STATUS_CHANGE" && <label className="field">Note for the manager (optional)<textarea name="note" rows={2} defaultValue={v("note")} className="input" /></label>}
      {err && <p role="alert" className="error-text">{err}</p>}
      <button className="btn-primary self-start" disabled={busy}>{busy ? "Sending…" : resubmitId ? "Send again for approval" : "Send for approval"}</button>
    </form>
  );
}
