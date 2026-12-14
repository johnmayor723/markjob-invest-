"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call } from "@/lib/client";
import type { User } from "@/lib/types";

function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const err = (k: string) => (errors[k]?.[0] ? <span className="error-text">{errors[k][0]}</span> : null);
  return { busy, setBusy, setErrors, msg, setMsg, err };
}

export function KycForm({ next }: { next?: string }) {
  const router = useRouter();
  const s = useSubmit();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    s.setBusy(true); s.setErrors({}); s.setMsg({});
    try {
      await call("/v1/me/kyc", { form: new FormData(e.currentTarget) });
      if (next?.startsWith("/") && !next.startsWith("//")) window.location.href = next;
      else router.refresh();
    } catch (x) {
      const er = x as Error & { details?: Record<string, string[]> };
      s.setErrors(er.details ?? {}); s.setMsg({ err: er.message }); s.setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" encType="multipart/form-data">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">ID type
          <select name="idType" className="input" defaultValue="NIN">
            <option value="NIN">NIN slip or card</option>
            <option value="INTERNATIONAL_PASSPORT">International passport</option>
            <option value="DRIVERS_LICENCE">Driver&apos;s licence</option>
            <option value="VOTERS_CARD">Voter&apos;s card</option>
          </select>
        </label>
        <label className="field">ID number<input name="idNumber" required className="input" />{s.err("idNumber")}</label>
      </div>
      <label className="field">Photo or scan of your ID<input name="idFile" type="file" required accept="image/*,application/pdf" className="text-sm font-normal" /><span className="text-sm font-normal text-muted">JPG, PNG or PDF, up to 8 MB</span>{s.err("idFile")}</label>
      <label className="field">Selfie holding the ID (optional)<input name="selfieFile" type="file" accept="image/*" capture="user" className="text-sm font-normal" /></label>
      {s.msg.err && <p role="alert" className="error-text">{s.msg.err}</p>}
      <button className="btn-primary self-start" disabled={s.busy}>{s.busy ? "Uploading…" : "Send for checking"}</button>
      <p className="text-[13px] text-muted">Your ID is only seen by Markjob&apos;s compliance team and is used to confirm who owns each property.</p>
    </form>
  );
}

export function ProfileForm({ user }: { user: User }) {
  const router = useRouter();
  const s = useSubmit();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    s.setBusy(true); s.setErrors({}); s.setMsg({});
    try {
      await call("/v1/me/profile", { method: "PATCH", json: Object.fromEntries(new FormData(e.currentTarget)) });
      s.setMsg({ ok: "Saved" });
      router.refresh();
    } catch (x) {
      const er = x as Error & { details?: Record<string, string[]> };
      s.setErrors(er.details ?? {}); s.setMsg({ err: er.message });
    }
    s.setBusy(false);
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">First name<input name="firstName" defaultValue={user.firstName} required className="input" />{s.err("firstName")}</label>
        <label className="field">Last name<input name="lastName" defaultValue={user.lastName} required className="input" />{s.err("lastName")}</label>
        <label className="field">Phone<input name="phone" type="tel" defaultValue={user.phone} required className="input" />{s.err("phone")}</label>
        <label className="field">Email<input value={user.email} disabled className="input bg-sand-2" /></label>
      </div>
      <label className="field">Address<input name="address" defaultValue={user.address ?? ""} autoComplete="street-address" className="input" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">Next of kin<input name="nextOfKinName" defaultValue={user.nextOfKinName ?? ""} className="input" /></label>
        <label className="field">Next of kin phone<input name="nextOfKinPhone" type="tel" defaultValue={user.nextOfKinPhone ?? ""} className="input" /></label>
      </div>
      {s.msg.err && <p role="alert" className="error-text">{s.msg.err}</p>}
      {s.msg.ok && <p role="status" className="text-sm font-semibold text-teal-dark">{s.msg.ok}</p>}
      <button className="btn-dark self-start" disabled={s.busy}>Save details</button>
    </form>
  );
}
