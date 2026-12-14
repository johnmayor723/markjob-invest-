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
    <div className="container-x py-14">
      <h1 className="text-[40px] font-extrabold text-forest">Estates</h1>
      <p className="mt-2 text-[17px] text-muted">Every estate has its title documents on record and a live plot map.</p>
      <nav aria-label="Filter estates" className="my-7 flex flex-wrap gap-2">
        {filters.map(([v, l]) => (
          <Link key={v} href={v ? `/estates?status=${v}` : "/estates"} aria-current={status === v ? "page" : undefined}
            className={`rounded-full px-4 py-2.5 text-sm font-semibold no-underline ${status === v ? "bg-forest text-white" : "border-[1.5px] border-[#cfd8d2] bg-white text-forest"}`}>
            {l}
          </Link>
        ))}
      </nav>
      {estates.length ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{estates.map((e) => <EstateCard key={e.id} estate={e} />)}</div>
      ) : (
        <p className="card p-8 text-muted">No estates match this filter yet.</p>
      )}
    </div>
  );
}
