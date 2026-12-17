"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call } from "@/lib/client";
import { CopyButton } from "./CopyButton";

export interface SellerOption { id: string; firstName: string; lastName: string; sellerProfile: { code: string; type: string; status: string } | null }

/** Picks the marketer or staff member for a client or a sale, and saves it. */
export function SellerPicker({ path, current, sellers, withSalesOption, label = "Marketer" }: {
  path: string; current: string | null; sellers: SellerOption[]; withSalesOption?: boolean; label?: string;
}) {
  const router = useRouter();
  const [v, setV] = useState(current ?? "");
  const [moveSales, setMoveSales] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="field text-sm">{label}
        <select className="input min-h-10 w-auto py-1.5 text-sm" value={v} onChange={(e) => setV(e.target.value)}>
          <option value="">Nobody (house sale)</option>
          {sellers.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} · {s.sellerProfile?.code}{s.sellerProfile?.status === "PENDING" ? " (pending)" : ""}</option>)}
        </select>
      </label>
      {withSalesOption && (
        <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={moveSales} onChange={(e) => setMoveSales(e.target.checked)} className="h-4 w-4 accent-[#0d6b52]" />Also credit their existing purchases</label>
      )}
      <button type="button" className="btn-dark min-h-10 px-4 py-2 text-sm" disabled={busy || v === (current ?? "")} onClick={async () => {
        setBusy(true); setMsg({});
        try {
          await call(path, { json: { sellerId: v || null, ...(withSalesOption ? { includeSales: moveSales } : {}) } });
          setMsg({ ok: "Saved" }); router.refresh();
        } catch (e) { setMsg({ err: (e as Error).message }); }
        setBusy(false);
      }}>{busy ? "…" : "Save"}</button>
      {msg.ok && <span role="status" className="text-sm font-semibold text-teal-dark">{msg.ok}</span>}
      {msg.err && <span role="alert" className="text-sm font-semibold text-danger">{msg.err}</span>}
    </div>
  );
}

/** Form that creates an account and shows the set-password link to pass on (email isn't connected yet). */
export function InviteForm({ path, children, submit, note }: { path: string; children: React.ReactNode; submit: string; note: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [res, setRes] = useState<{ link?: string; code?: string; err?: string }>({});
  return (
    <form className="flex flex-col gap-4" onSubmit={async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      setBusy(true); setErrors({}); setRes({});
      try {
        const r = await call<{ setPasswordLink: string; code?: string }>(path, { json: Object.fromEntries(new FormData(form)) });
        setRes({ link: r.setPasswordLink, code: r.code }); form.reset(); router.refresh();
      } catch (x) {
        const er = x as Error & { details?: Record<string, string[]> };
        setErrors(er.details ?? {}); setRes({ err: er.message });
      }
      setBusy(false);
    }}>
      {children}
      {Object.entries(errors).map(([k, v]) => <p key={k} className="error-text">{k}: {v?.[0]}</p>)}
      {res.err && <p role="alert" className="error-text">{res.err}</p>}
      {res.link && (
        <div role="status" className="rounded-xl bg-mint p-4 text-sm text-teal-dark">
          <p className="font-semibold">Account created{res.code ? ` · sales code ${res.code}` : ""}.</p>
          <p className="mt-1">{note}</p>
          <p className="mt-2 break-all rounded-lg bg-white px-3 py-2 font-mono text-xs text-ink">{res.link}</p>
          <div className="mt-2"><CopyButton text={res.link} /></div>
        </div>
      )}
      <button className="btn-dark self-start" disabled={busy}>{busy ? "Creating…" : submit}</button>
    </form>
  );
}

/** Plot number lookup: estate + number, then opens the plot's page. */
export function PlotLookup({ estates, base, initialEstate }: { estates: { id: string; name: string }[]; base: string; initialEstate?: string }) {
  const router = useRouter();
  const [estate, setEstate] = useState(initialEstate ?? estates[0]?.id ?? "");
  const [n, setN] = useState("");
  return (
    <form className="flex flex-wrap items-end gap-3" role="search" onSubmit={(e) => { e.preventDefault(); if (estate && n) router.push(`${base}?estateId=${estate}&number=${encodeURIComponent(n.trim())}`); }}>
      <label className="field">Estate
        <select className="input w-auto" value={estate} onChange={(e) => setEstate(e.target.value)}>{estates.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      </label>
      <label className="field">Plot number<input className="input w-36" inputMode="numeric" pattern="[0-9]*" required value={n} onChange={(e) => setN(e.target.value)} placeholder="e.g. 214" /></label>
      <button className="btn-primary">Look up plot</button>
    </form>
  );
}

/** Creates a fresh set-password link and shows it to copy. */
export function NewLinkButton({ path }: { path: string }) {
  const [link, setLink] = useState("");
  const [err, setErr] = useState("");
  return (
    <span className="flex max-w-[360px] flex-col items-end gap-2">
      <button type="button" className="btn-outline min-h-10 px-4 py-2 text-sm" onClick={async () => {
        setErr("");
        try { setLink((await call<{ setPasswordLink: string }>(path, { json: {} })).setPasswordLink); } catch (e) { setErr((e as Error).message); }
      }}>New set-password link</button>
      {link && <span className="flex flex-col items-end gap-1"><span className="break-all rounded-lg bg-mint px-3 py-2 font-mono text-xs">{link}</span><CopyButton text={link} /></span>}
      {err && <span role="alert" className="text-xs font-semibold text-danger">{err}</span>}
    </span>
  );
}
