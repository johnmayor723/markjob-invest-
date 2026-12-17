"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call } from "@/lib/client";

export function OnboardingForm({ defaults, accepted, rate }: { defaults: Record<string, string>; accepted: string | null; rate: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const err = (k: string) => (errors[k]?.[0] ? <span className="error-text">{errors[k][0]}</span> : null);
  return (
    <form className="flex flex-col gap-4" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setErrors({}); setMsg({});
      try {
        await call("/v1/agent/onboarding", { method: "PUT", json: Object.fromEntries(new FormData(e.currentTarget)) });
        setMsg({ ok: "Saved" }); router.refresh();
      } catch (x) { const er = x as Error & { details?: Record<string, string[]> }; setErrors(er.details ?? {}); setMsg({ err: er.message }); }
      setBusy(false);
    }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">Bank<input name="bankName" required defaultValue={defaults.bankName} className="input" placeholder="e.g. GTBank" />{err("bankName")}</label>
        <label className="field">Account number<input name="accountNumber" required inputMode="numeric" maxLength={10} defaultValue={defaults.accountNumber} className="input" />{err("accountNumber")}</label>
        <label className="field">Account name<input name="accountName" required defaultValue={defaults.accountName} className="input" />{err("accountName")}</label>
        <label className="field">Where you sell (optional)<input name="region" defaultValue={defaults.region} className="input" placeholder="e.g. Lekki, Abuja, UK diaspora" /></label>
      </div>
      <div className="max-h-56 overflow-y-auto rounded-xl border border-line bg-sand-2 p-4 text-sm">
        <p className="font-bold">Markjob independent marketer agreement (summary)</p>
        <p className="mt-2 text-amber-ink">DRAFT: Markjob to supply the final agreement text and commission terms.</p>
        <ul className="mt-2 list-disc pl-5">
          <li>You are an independent marketer, not an employee of Markjob Real Estate.</li>
          <li>You earn {rate}% commission on each client payment Markjob receives and confirms, paid after approval.</li>
          <li>Clients always pay Markjob directly. Never collect money from clients yourself.</li>
          <li>Only use prices, plans and documents published by Markjob. Don&apos;t promise returns or titles Markjob hasn&apos;t confirmed.</li>
          <li>Markjob can suspend your account for misconduct, and void commission on payments that are reversed.</li>
        </ul>
      </div>
      {accepted ? <p className="text-sm text-teal-dark">Agreement accepted on {accepted}.</p> : (
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="acceptAgreement" className="mt-0.5 h-5 w-5 accent-[#0d6b52]" /><span>I have read and accept the Markjob independent marketer agreement.</span></label>
      )}
      {accepted && <input type="hidden" name="acceptAgreement" value="true" />}
      {err("acceptAgreement")}
      {msg.err && <p role="alert" className="error-text">{msg.err}</p>}
      {msg.ok && <p role="status" className="text-sm font-semibold text-teal-dark">{msg.ok}</p>}
      <button className="btn-primary self-start" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
    </form>
  );
}
