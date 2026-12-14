"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call } from "@/lib/client";

/** A button that calls the API and refreshes the page. Optional confirm prompt and reason prompt. */
export function ActionButton({ path, method = "POST", body, label, confirm, askReason, className = "btn-dark", done }: {
  path: string; method?: string; body?: Record<string, unknown>; label: string; confirm?: string; askReason?: string; className?: string; done?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" className={`${className} min-h-10 px-4 py-2 text-sm`} disabled={busy} onClick={async () => {
        let extra: Record<string, unknown> = {};
        if (askReason) {
          const r = window.prompt(askReason);
          if (!r) return;
          extra = { reason: r, note: r };
        }
        if (confirm && !window.confirm(confirm)) return;
        setBusy(true); setErr("");
        try { await call(path, { method, json: { ...body, ...extra } }); router.refresh(); if (done) alert(done); }
        catch (e) { setErr((e as Error).message); }
        setBusy(false);
      }}>{busy ? "…" : label}</button>
      {err && <span role="alert" className="text-xs font-semibold text-danger">{err}</span>}
    </span>
  );
}

/** A form that sends its fields to the API (multipart when it has a file input) and refreshes. */
export function ApiForm({ path, method = "POST", children, submit, className = "flex flex-col gap-4", success, reset = true, json }: {
  path: string; method?: string; children: React.ReactNode; submit: string; className?: string; success?: string; reset?: boolean; json?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  return (
    <form className={className} onSubmit={async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const fd = new FormData(form);
      const hasFile = [...fd.values()].some((v) => v instanceof File && v.size > 0);
      for (const [k, v] of [...fd.entries()]) if (v instanceof File && v.size === 0) fd.delete(k);
      setBusy(true); setErrors({}); setMsg({});
      try {
        await call(path, json || !hasFile ? { method, json: Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) } : { method, form: fd });
        setMsg({ ok: success ?? "Saved" });
        if (reset) form.reset();
        router.refresh();
      } catch (x) {
        const er = x as Error & { details?: Record<string, string[]> };
        setErrors(er.details ?? {}); setMsg({ err: er.message });
      }
      setBusy(false);
    }}>
      {children}
      {Object.entries(errors).map(([k, v]) => <p key={k} className="error-text">{k}: {v?.[0]}</p>)}
      {msg.err && <p role="alert" className="error-text">{msg.err}</p>}
      {msg.ok && <p role="status" className="text-sm font-semibold text-teal-dark">{msg.ok}</p>}
      <button className="btn-dark self-start" disabled={busy}>{busy ? "Saving…" : submit}</button>
    </form>
  );
}

/** Status dropdown that saves on change. */
export function StatusSelect({ path, value, options, field = "status", label }: { path: string; value: string; options: [string, string][]; field?: string; label: string }) {
  const router = useRouter();
  const [v, setV] = useState(value);
  const [err, setErr] = useState("");
  return (
    <span className="inline-flex flex-col">
      <select aria-label={label} className="input min-h-10 w-auto py-1.5 text-sm" value={v} onChange={async (e) => {
        const nv = e.target.value; const prev = v; setV(nv); setErr("");
        try { await call(path, { method: "PATCH", json: { [field]: nv } }); router.refresh(); } catch (x) { setV(prev); setErr((x as Error).message); }
      }}>{options.map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select>
      {err && <span role="alert" className="text-xs font-semibold text-danger">{err}</span>}
    </span>
  );
}
