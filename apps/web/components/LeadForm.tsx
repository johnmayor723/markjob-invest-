"use client";
import { useState } from "react";

/** Site-visit booking or general enquiry. Posts to the public API through the proxy. */
export function LeadForm({ estateSlug, estates, mode = "visit" }: { estateSlug?: string; estates?: { slug: string; name: string }[]; mode?: "visit" | "enquiry" }) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    setErrors({});
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const r = await fetch(`/api/proxy/v1/${mode === "visit" ? "site-visits" : "leads"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, source: mode === "visit" ? "site-visit-form" : "contact-form" }),
    });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) {
      setErrors(body.details ?? {});
      setError(body.error ?? "Couldn't send. Please try again.");
      setState("idle");
      return;
    }
    setState("done");
  }

  if (state === "done") {
    return (
      <div role="status" className="rounded-2xl bg-mint p-6 text-teal-ink">
        <p className="font-display text-xl font-bold">Thank you, we&apos;ve got it.</p>
        <p className="mt-1">Our sales team will call you to confirm{mode === "visit" ? " your visit" : ""}.</p>
      </div>
    );
  }

  const err = (k: string) => errors[k]?.[0] && <span className="error-text">{errors[k]![0]}</span>;
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">Full name<input name="name" required autoComplete="name" className="input" />{err("name")}</label>
        <label className="field">Phone<input name="phone" required type="tel" autoComplete="tel" className="input" />{err("phone")}</label>
      </div>
      <label className="field">Email (optional)<input name="email" type="email" autoComplete="email" className="input" />{err("email")}</label>
      {estates ? (
        <label className="field">Estate
          <select name="estateSlug" defaultValue={estateSlug} className="input">
            {estates.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
          </select>
        </label>
      ) : <input type="hidden" name="estateSlug" value={estateSlug ?? ""} />}
      {mode === "visit" && <label className="field">Preferred date<input name="preferredDate" type="date" min={today} required className="input" />{err("preferredDate")}</label>}
      <label className="field">Message (optional)<textarea name="message" rows={3} className="input" /></label>
      {error && <p role="alert" className="error-text">{error}</p>}
      <button className="btn-primary self-start" disabled={state === "sending"}>{state === "sending" ? "Sending…" : mode === "visit" ? "Book my visit" : "Send enquiry"}</button>
    </form>
  );
}
