import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { apiOrNull } from "@/lib/api";
import { requireUser } from "@/lib/session";
import type { Estate } from "@/lib/types";
import { InvestForm } from "./InvestForm";

export const metadata: Metadata = { title: "Invest", robots: { index: false } };

export default async function InvestPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ type?: string; plot?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/estates/${slug}/invest`);
  const d = await apiOrNull<{ estate: Estate; availableSizes: { sizeSqm: number; count: number }[] }>(`/v1/estates/${encodeURIComponent(slug)}`, { auth: false });
  if (!d) notFound();
  const types = d.estate.propertyTypes.filter((p) => p.price !== null);
  return (
    <div className="container-x max-w-[960px] py-12">
      <p className="text-sm text-muted"><Link href={`/estates/${slug}`} className="text-forest no-underline">← {d.estate.name}</Link></p>
      <h1 className="mt-3 text-[36px] font-extrabold text-forest">Invest in {d.estate.name}</h1>
      {user.kycStatus === "NONE" || user.kycStatus === "REJECTED" ? (
        <div className="card mt-8 p-8">
          <h2 className="text-xl font-bold text-forest">First, verify your identity</h2>
          <p className="mt-2 text-[17px] text-muted">
            {user.kycStatus === "REJECTED" ? "Your last ID upload couldn't be accepted. Please upload it again." : "Before you reserve a plot we need a photo of your ID. It takes about two minutes."}
          </p>
          <Link href={`/portal/profile?next=${encodeURIComponent(`/estates/${slug}/invest`)}#kyc`} className="btn-primary mt-5">Verify my identity</Link>
        </div>
      ) : types.length === 0 ? (
        <p className="card mt-8 p-8 text-muted">Prices for this estate are on request. Please contact sales.</p>
      ) : (
        <InvestForm estate={{ slug: d.estate.slug, name: d.estate.name }} types={types} plans={d.estate.plans ?? []} sizes={d.availableSizes} initialType={sp.type} initialPlot={sp.plot} kycPending={user.kycStatus === "PENDING"} />
      )}
    </div>
  );
}
