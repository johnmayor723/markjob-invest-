import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import { api, ApiError } from "@/lib/api";
import type { Payment } from "@/lib/types";

/** Paystack sends the investor back here with ?reference=…; we verify with the API before showing a result. */
export default async function Callback({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const sp = await searchParams;
  const ref = sp.reference ?? sp.trxref ?? "";
  let payment: (Payment & { holdingId?: string }) | null = null;
  let error = "";
  try {
    payment = (await api<{ payment: Payment & { holdingId: string } }>(`/v1/payments/verify/${encodeURIComponent(ref)}`)).payment;
  } catch (e) {
    error = e instanceof ApiError ? e.message : "We couldn't check this payment.";
  }
  const ok = payment?.status === "SUCCESS";
  return (
    <div className="mx-auto max-w-lg py-10">
      <div className="card p-8 text-center">
        <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${ok ? "bg-mint" : "bg-amber-bg"}`} aria-hidden="true">
          {ok ? <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0d6b52" strokeWidth="3"><path d="M5 12l5 5 9-10" /></svg> : <span className="text-2xl font-bold text-amber-ink">!</span>}
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-forest">
          {ok ? "Payment received" : payment?.status === "FAILED" ? "Payment didn't go through" : payment ? "Payment is processing" : "Payment not found"}
        </h1>
        <p className="mt-2 text-muted">
          {ok ? `${formatNaira(payment!.amount)} has been added to your account. Your receipt is in Documents.` : payment?.status === "FAILED" ? payment.failureReason ?? "Your bank declined it. You haven't been charged." : payment ? "We're waiting for confirmation from the bank. This page will show the result once it's in; you can also check Payments." : error}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {payment?.holdingId && <Link href={`/portal/properties/${payment.holdingId}`} className="btn-primary">View property</Link>}
          <Link href="/portal" className="btn-outline">Go to portfolio</Link>
        </div>
      </div>
    </div>
  );
}
