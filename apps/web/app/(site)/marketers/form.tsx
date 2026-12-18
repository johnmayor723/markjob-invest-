"use client";
import Link from "next/link";
import { useActionState } from "react";
import { marketerApplyAction, type FormState } from "@/app/actions";

const Err = ({ s, k }: { s: FormState; k: string }) => (s.fields?.[k]?.[0] ? <span className="error-text">{s.fields[k]![0]}</span> : null);

export function MarketerApplyForm() {
  const [s, act, pending] = useActionState(marketerApplyAction, {});
  const v = s.values ?? {};
  return (
    <form action={act} className="mt-4 flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">First name<input name="firstName" required autoComplete="given-name" defaultValue={v.firstName} className="input" /><Err s={s} k="firstName" /></label>
        <label className="field">Last name<input name="lastName" required autoComplete="family-name" defaultValue={v.lastName} className="input" /><Err s={s} k="lastName" /></label>
      </div>
      <label className="field">Email<input name="email" type="email" required autoComplete="email" defaultValue={v.email} className="input" /><Err s={s} k="email" /></label>
      <label className="field">Phone<input name="phone" type="tel" required autoComplete="tel" defaultValue={v.phone} className="input" /><Err s={s} k="phone" /></label>
      <label className="field">Password<input name="password" type="password" required autoComplete="new-password" className="input" /><span className="text-sm font-normal text-muted">At least 8 characters</span><Err s={s} k="password" /></label>
      <label className="field">Where you sell (optional)<input name="region" defaultValue={v.region} className="input" placeholder="e.g. Lekki, Abuja, UK diaspora" /></label>
      <label className="field">Sales experience (optional)<textarea name="experience" rows={3} defaultValue={v.experience} className="input" placeholder="Property, insurance, banking…" /></label>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="terms" className="mt-0.5 h-5 w-5 accent-teal-dark" /><span>I agree to Markjob&apos;s terms and privacy policy, and to being contacted about my application.</span></label>
      <Err s={s} k="terms" />
      {s.error && <p role="alert" className="error-text">{s.error}</p>}
      <button className="btn-primary py-3.5" disabled={pending}>{pending ? "Sending…" : "Apply and continue"}</button>
      <p className="text-sm">Already applied? <Link href="/login?next=/agent" className="font-semibold text-forest">Sign in</Link></p>
    </form>
  );
}
