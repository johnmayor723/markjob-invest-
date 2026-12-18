import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CONTACT } from "@/lib/config";

export const metadata: Metadata = { title: "About us" };

const values = [
  ["Documented land", "Estates with title on record, surveyed plots and receipts for every payment."],
  ["Flexible payment", "Outright or monthly plans, tracked in your account."],
  ["Built by us", "We deliver the roads, drainage and homes in our estates."],
];

// TODO(Markjob): company history and leadership names, photos and bios. Nothing is shown until supplied.
export default function About() {
  return (
    <>
      <div className="container-x grid gap-10 py-14 lg:grid-cols-12 lg:gap-8 lg:py-20">
        <h1 className="text-forest lg:col-span-6">About Markjob Real Estate</h1>
        <div className="lg:col-span-6">
          <p className="prose-copy">
            Markjob Real Estate Ltd ({CONTACT.rc}) develops and sells estates on the Lagos–Badagry Expressway, starting with Heirs Garden Estate in Mowo. You can buy a serviced plot or one of our house types, pay outright or in instalments, and follow your purchase from deposit to allocation in your investor account.
          </p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/estates" className="btn-primary">See our estates</Link><Link href="/contact" className="btn-outline">Visit our office</Link></div>
        </div>
      </div>
      <figure className="container-x">
        <div className="relative aspect-[16/9] lg:aspect-[21/9]"><Image src="/img/sunset.jpg" alt="Heirs Garden at dusk" fill priority sizes="(min-width: 1240px) 1180px, 100vw" className="object-cover" /></div>
        <figcaption className="mt-2 text-sm text-muted">Artist&apos;s impression</figcaption>
      </figure>
      <div className="container-x py-20 lg:py-28">
        <div className="rows">
          {values.map(([t, d]) => (
            <div key={t} className="grid gap-x-8 gap-y-2 py-7 md:grid-cols-12"><h2 className="h-item text-forest md:col-span-5">{t}</h2><p className="text-[17px] leading-relaxed text-muted md:col-span-7">{d}</p></div>
          ))}
        </div>
      </div>
    </>
  );
}
