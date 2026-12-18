import type { Metadata } from "next";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Estate } from "@/lib/types";
import { EstateCard } from "@/components/EstateCard";

export const metadata: Metadata = { title: "Estates", description: "Markjob estates open for investment on the Lagos–Badagry Expressway." };

const filters = [["", "All"], ["OFF_PLAN", "Off-plan"], ["UNDER_CONSTRUCTION", "Under construction"], ["COMPLETED", "Completed"], ["PLANNED", "Planned"]];

export default async function Estates({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "" } = await searchParams;
  const { estates } = await api<{ estates: Estate[] }>(`/v1/estates${status ? `?status=${encodeURIComponent(status)}` : ""}`, { auth: false });
  return (
    <div className="container-x py-14 lg:py-20">
      <h1 className="text-forest">Estates</h1>
      <p className="lead mt-4 text-muted">Every estate has its title documents on record and a live plot map.</p>
      <nav aria-label="Filter estates" className="my-10 flex flex-wrap gap-x-6 gap-y-1 border-b border-line">
        {filters.map(([v, l]) => (
          <Link key={v} href={v ? `/estates?status=${v}` : "/estates"} aria-current={status === v ? "page" : undefined}
            className={`-mb-px border-b-2 py-3 no-underline ${status === v ? "border-forest font-semibold text-forest" : "border-transparent text-muted hover:text-forest"}`}>
            {l}
          </Link>
        ))}
      </nav>
      {estates.length ? (
        <div className="flex flex-col gap-16">{estates.map((e, i) => <EstateCard key={e.id} estate={e} as="h2" priority={i === 0} />)}</div>
      ) : (
        <p className="py-8 text-[17px] text-muted">No estates match this filter yet.</p>
      )}
    </div>
  );
}
