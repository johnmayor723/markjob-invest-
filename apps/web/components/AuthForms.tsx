"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { forgotAction, loginAction, registerAction, resetAction, type FormState } from "@/app/actions";

const Err = ({ s, k }: { s: FormState; k: string }) => (s.fields?.[k]?.[0] ? <span className="error-text">{s.fields[k]![0]}</span> : null);

function PasswordInput({ name, autoComplete }: { name: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input name={name} type={show ? "text" : "password"} required autoComplete={autoComplete} className="input pr-20" />
      <button type="button" onClick={() => setShow(!show)} className="absolute right-1 top-1/2 min-h-9 -translate-y-1/2 rounded-lg px-3 text-sm font-semibold text-teal-dark" aria-pressed={show}>
        {show ? "Hide" : "Show"}
      </button>
    </span>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [s, act, pending] = useActionState(loginAction, {});
  return (
    <form action={act} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="field">Email<input name="email" type="email" required autoComplete="email" defaultValue={s.values?.email} className="input" /><Err s={s} k="email" /></label>
      <label className="field">Password<PasswordInput name="password" autoComplete="current-password" /><Err s={s} k="password" /></label>
      {s.error && <p role="alert" className="error-text">{s.error}</p>}
      <button className="btn-primary py-3.5" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <div className="flex justify-between text-sm"><Link href="/forgot-password" className="font-semibold text-forest">Forgot password?</Link><Link href="/register" className="font-semibold text-forest">Open an account</Link></div>
    </form>
  );
}

export function RegisterForm({ referral, next, agent }: { referral?: string; next?: string; agent?: string }) {
  const [s, act, pending] = useActionState(registerAction, {});
  const v = s.values ?? {};
  return (
    <form action={act} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <input type="hidden" name="agentCode" value={v.agentCode ?? agent ?? ""} />
      {(v.agentCode || agent) && <p className="rounded-xl bg-mint px-4 py-3 text-sm text-teal-dark">Your Markjob marketer ({(v.agentCode || agent)!.toUpperCase()}) will look after your account.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">First name<input name="firstName" required autoComplete="given-name" defaultValue={v.firstName} className="input" /><Err s={s} k="firstName" /></label>
        <label className="field">Last name<input name="lastName" required autoComplete="family-name" defaultValue={v.lastName} className="input" /><Err s={s} k="lastName" /></label>
      </div>
      <label className="field">Email<input name="email" type="email" required autoComplete="email" defaultValue={v.email} className="input" /><Err s={s} k="email" /></label>
      <label className="field">Phone<input name="phone" type="tel" required autoComplete="tel" defaultValue={v.phone} placeholder="0803 000 0000" className="input" /><Err s={s} k="phone" /></label>
      <label className="field">Password<PasswordInput name="password" autoComplete="new-password" /><span className="text-sm font-normal text-muted">At least 8 characters</span><Err s={s} k="password" /></label>
      <label className="field">Referral code (optional)<input name="referralCode" defaultValue={v.referralCode ?? referral} className="input uppercase" /><Err s={s} k="referralCode" /></label>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="terms" className="mt-0.5 h-5 w-5 accent-[#0d6b52]" /><span>I agree to Markjob&apos;s terms and privacy policy, and to being contacted about my account.</span></label>
      <Err s={s} k="terms" />
      {s.error && <p role="alert" className="error-text">{s.error}</p>}
      <button className="btn-primary py-3.5" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
      <p className="text-sm">Already have an account? <Link href="/login" className="font-semibold text-forest">Sign in</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const [s, act, pending] = useActionState(forgotAction, {});
  if (s.ok) return <p role="status" className="rounded-xl bg-mint p-4">If that email has an account, a reset link is on its way. It works for one hour.</p>;
  return (
    <form action={act} className="flex flex-col gap-4">
      <label className="field">Email<input name="email" type="email" required autoComplete="email" className="input" /><Err s={s} k="email" /></label>
      <button className="btn-primary" disabled={pending}>Send reset link</button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [s, act, pending] = useActionState(resetAction, {});
  return (
    <form action={act} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <label className="field">New password<PasswordInput name="password" autoComplete="new-password" /><Err s={s} k="password" /></label>
      {s.error && <p role="alert" className="error-text">{s.error}</p>}
      <button className="btn-primary" disabled={pending}>Save new password</button>
    </form>
  );
}
