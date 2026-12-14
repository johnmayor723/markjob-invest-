import type { Metadata } from "next";
import { api } from "@/lib/api";
import { LeadForm } from "@/components/LeadForm";
import { CONTACT, WHATSAPP } from "@/lib/config";
import type { Estate } from "@/lib/types";

export const metadata: Metadata = { title: "Book a site visit" };

export default async function Contact({ searchParams }: { searchParams: Promise<{ estate?: string }> }) {
  const { estate } = await searchParams;
  const { estates } = await api<{ estates: Estate[] }>("/v1/estates", { auth: false });
  return (
    <div className="container-x flex flex-wrap gap-10 py-14">
      <div className="flex-[1_1_520px]">
        <h1 className="text-[40px] font-extrabold text-forest">Book a free site visit</h1>
        <p className="mt-2 text-[17px] text-muted">Pick a day and we&apos;ll call to confirm a time. Inspections run Monday to Saturday.</p>
        <div className="card mt-6 p-6"><LeadForm estates={estates.map((e) => ({ slug: e.slug, name: e.name }))} estateSlug={estate ?? estates[0]?.slug} /></div>
      </div>
      <aside className="flex flex-[1_1_300px] flex-col gap-4 text-[15px] leading-relaxed">
        <div className="card p-6"><h2 className="font-bold text-forest">Head office</h2><p className="mt-1">{CONTACT.head}</p></div>
        <div className="card p-6"><h2 className="font-bold text-forest">Branch</h2><p className="mt-1">{CONTACT.branch}</p></div>
        <div className="card p-6"><h2 className="font-bold text-forest">Call or write</h2><p className="mt-1">{CONTACT.phones.join(" · ")}</p><p><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
          <a className="btn-primary mt-4" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></div>
      </aside>
    </div>
  );
}
