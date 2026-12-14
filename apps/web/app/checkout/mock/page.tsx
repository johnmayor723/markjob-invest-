"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { call } from "@/lib/client";

function MockCheckout() {
  const ref = useSearchParams().get("reference") ?? "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function finish(outcome: "success" | "fail") {
    setBusy(true);
    try {
      await call(`/v1/payments/mock/${encodeURIComponent(ref)}/complete`, { json: { outcome } });
      window.location.href = `/portal/payments/callback?reference=${encodeURIComponent(ref)}`;
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-sand p-6">
      <div className="card w-full max-w-md p-8">
        <p className="chip bg-amber-bg text-amber-ink">Test mode</p>
        <h1 className="mt-3 text-2xl font-extrabold text-forest">Test checkout</h1>
        <p className="mt-2 text-muted">No Paystack key is set, so this stands in for the real payment page. Nothing is charged.</p>
        <p className="mt-4 text-sm">Reference: <code>{ref}</code></p>
        {error && <p role="alert" className="error-text mt-3">{error}</p>}
        <div className="mt-6 flex gap-3">
          <button className="btn-primary" disabled={busy} onClick={() => finish("success")}>Pay successfully</button>
          <button className="btn-outline" disabled={busy} onClick={() => finish("fail")}>Decline</button>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense><MockCheckout /></Suspense>;
}
