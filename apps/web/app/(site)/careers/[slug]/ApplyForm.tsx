"use client";
import { useState } from "react";
import { call } from "@/lib/client";

export function ApplyForm({ slug }: { slug: string }) {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [msg, setMsg] = useState<{ ok?: boolean; err?: string }>({});
  const err = (k: string) => (errors[k]?.[0] ? <span className="error-text">{errors[k][0]}</span> : null);
  if (msg.ok) return <p role="status" className="mt-4 rounded-xl bg-mint p-4 text-teal-dark">Thank you. Your application has been received and we&apos;ve emailed you a confirmation. We&apos;ll be in touch if you&apos;re shortlisted.</p>;
  return (
    <form className="mt-4 flex flex-col gap-4" encType="multipart/form-data" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setErrors({}); setMsg({});
      try { await call(`/v1/careers/${slug}/apply`, { form: new FormData(e.currentTarget) }); setMsg({ ok: true }); }
      catch (x) { const er = x as Error & { details?: Record<string, string[]> }; setErrors(er.details ?? {}); setMsg({ err: er.message }); }
      setBusy(false);
    }}>
      <label className="field">Full name<input name="name" required autoComplete="name" className="input" />{err("name")}</label>
      <label className="field">Email<input name="email" type="email" required autoComplete="email" className="input" />{err("email")}</label>
      <label className="field">Phone<input name="phone" type="tel" required autoComplete="tel" className="input" />{err("phone")}</label>
      <label className="field">Where you live (optional)<input name="location" className="input" placeholder="e.g. Ajah, Lagos" /></label>
      <label className="field">LinkedIn profile (optional)<input name="linkedin" type="url" className="input" placeholder="https://" />{err("linkedin")}</label>
      <label className="field">CV<input name="cv" type="file" required accept="application/pdf" className="text-sm font-normal" /><span className="text-sm font-normal text-muted">PDF, up to 8 MB</span>{err("cv")}</label>
      <label className="field">Why you&apos;re a good fit (optional)<textarea name="coverNote" rows={5} maxLength={4000} className="input" /></label>
      {msg.err && <p role="alert" className="error-text">{msg.err}</p>}
      <button className="btn-primary" disabled={busy}>{busy ? "Sending…" : "Send application"}</button>
      <p className="text-xs text-muted">We use your details only to assess your application.</p>
    </form>
  );
}
