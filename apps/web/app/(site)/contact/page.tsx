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
    <div className="container-x grid gap-12 py-14 lg:grid-cols-12 lg:gap-8 lg:py-20">
      <div className="lg:col-span-7">
        <h1 className="text-forest">Book a free site visit</h1>
        <p className="lead mt-4 text-muted">Pick a day and we&apos;ll call to confirm a time. Inspections run Monday to Saturday.</p>
        <div className="mt-10"><LeadForm estates={estates.map((e) => ({ slug: e.slug, name: e.name }))} estateSlug={estate ?? estates[0]?.slug} /></div>
      </div>
      <aside className="rows self-start text-[17px] leading-relaxed lg:col-span-4 lg:col-start-9">
        <div className="py-6"><h2 className="h-item text-forest">Head office</h2><p className="mt-1">{CONTACT.head}</p></div>
        <div className="py-6"><h2 className="h-item text-forest">Branch</h2><p className="mt-1">{CONTACT.branch}</p></div>
        <div className="py-6"><h2 className="h-item text-forest">Call or write</h2><p className="mt-1">{CONTACT.phones.map((p) => <a key={p} className="block w-fit py-1" href={`tel:${p.replace(/\s/g, "")}`}>{p}</a>)}</p><p><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
          <a className="btn-primary mt-4" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></div>
      </aside>
    </div>
  );
}
