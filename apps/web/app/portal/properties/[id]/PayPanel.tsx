"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatNaira } from "@markjob/shared";
import { call } from "@/lib/client";

export function PayPanel({ holdingId, nextDue, balance, depositOnly }: { holdingId: string; nextDue: { label: string; dueDate: string; amount: number } | null; balance: number; depositOnly: boolean }) {
  const router = useRouter();
  const [choice, setChoice] = useState<"next" | "full" | "custom">("next");
  const [custom, setCustom] = useState("");
  const [method, setMethod] = useState<"online" | "transfer">("online");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const amount = choice === "next" ? nextDue?.amount ?? balance : choice === "full" ? balance : Math.round(Number(custom.replace(/[^\d]/g, "")) || 0);

  async function payOnline() {
    setBusy(true);
    setMsg({});
    try {
      const r = await call<{ authorizationUrl: string }>("/v1/payments/initialize", { json: { holdingId, amount } });
      window.location.href = r.authorizationUrl;
    } catch (e) {
      setMsg({ err: (e as Error).message });
      setBusy(false);
    }
  }

  async function sendTransfer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg({});
    const fd = new FormData(e.currentTarget);
    fd.set("holdingId", holdingId);
    fd.set("amount", String(amount));
    try {
      await call("/v1/payments/bank-transfer", { form: fd });
      setMsg({ ok: "Thanks. We'll confirm your transfer, usually within one working day." });
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch (err) {
      setMsg({ err: (err as Error).message });
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-3">
      {nextDue && (
        <p className={`rounded-xl p-3 text-sm ${new Date(nextDue.dueDate) < new Date() ? "bg-[#fbe6e1] text-danger" : "bg-amber-bg text-[#5e2f0b]"}`}>
          <strong>{nextDue.label}:</strong> {formatNaira(nextDue.amount)} due {new Date(nextDue.dueDate).toLocaleDateString("en-NG", { dateStyle: "medium" })}
        </p>
      )}
      <fieldset className="flex flex-col gap-2 text-[15px]">
        <legend className="mb-1 font-semibold">Amount</legend>
        <label className="flex items-center gap-2"><input type="radio" checked={choice === "next"} onChange={() => setChoice("next")} className="h-5 w-5 accent-[#0d6b52]" />{depositOnly ? "Deposit" : "Next payment"} ({formatNaira(nextDue?.amount ?? balance)})</label>
        {!depositOnly && <label className="flex items-center gap-2"><input type="radio" checked={choice === "full"} onChange={() => setChoice("full")} className="h-5 w-5 accent-[#0d6b52]" />Pay off everything ({formatNaira(balance)})</label>}
        {!depositOnly && (
          <label className="flex items-center gap-2"><input type="radio" checked={choice === "custom"} onChange={() => setChoice("custom")} className="h-5 w-5 accent-[#0d6b52]" />Other amount
            {choice === "custom" && <input inputMode="numeric" aria-label="Amount in naira" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="₦" className="input ml-1 w-36" />}
          </label>
        )}
      </fieldset>
      <div className="flex gap-1 rounded-full bg-sand-2 p-1 text-sm" role="tablist">
        <button type="button" role="tab" aria-selected={method === "online"} onClick={() => setMethod("online")} className={`flex-1 rounded-full px-3 py-2 font-semibold ${method === "online" ? "bg-forest text-white" : ""}`}>Card, USSD or bank</button>
        <button type="button" role="tab" aria-selected={method === "transfer"} onClick={() => setMethod("transfer")} className={`flex-1 rounded-full px-3 py-2 font-semibold ${method === "transfer" ? "bg-forest text-white" : ""}`}>I paid by transfer</button>
      </div>
      {method === "online" ? (
        <button className="btn-primary" disabled={busy || amount < 1000} onClick={payOnline}>{busy ? "Opening checkout…" : `Pay ${formatNaira(amount)}`}</button>
      ) : (
        <form onSubmit={sendTransfer} className="flex flex-col gap-3">
          <p className="text-sm text-muted">Transfer {formatNaira(amount)} to Markjob Real Estate Ltd, [BANK NAME] [ACCOUNT NUMBER], then tell us here.</p>
          <label className="field">Your bank&apos;s transfer reference<input name="bankReference" required className="input" /></label>
          <label className="field">Transfer slip (optional)<input name="proof" type="file" accept="image/*,application/pdf" className="text-sm font-normal" /></label>
          <button className="btn-dark" disabled={busy || amount < 1000}>{busy ? "Sending…" : "Send for confirmation"}</button>
        </form>
      )}
      {msg.err && <p role="alert" className="error-text">{msg.err}</p>}
      {msg.ok && <p role="status" className="rounded-xl bg-mint p-3 text-sm">{msg.ok}</p>}
    </div>
  );
}
