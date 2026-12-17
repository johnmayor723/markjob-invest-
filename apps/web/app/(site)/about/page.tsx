import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CONTACT } from "@/lib/config";

export const metadata: Metadata = { title: "About us" };

export default function About() {
  return (
    <div className="container-x py-14">
      <div className="flex flex-wrap items-center gap-10">
        <div className="flex-[1_1_420px]">
          <h1 className="text-[40px] font-extrabold text-forest">About Markjob Real Estate</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-[#2c3c34]">
            Markjob Real Estate Ltd ({CONTACT.rc}) develops and sells estates on the Lagos–Badagry Expressway, starting with Heirs Garden Estate in Mowo. You can buy a serviced plot or one of our house types, pay outright or in instalments, and follow your purchase from deposit to allocation in your investor account.
          </p>
          <p className="mt-4 text-[17px] leading-relaxed text-[#2c3c34]">[COMPANY HISTORY AND LEADERSHIP: TO BE SUPPLIED BY MARKJOB]</p>
          <div className="mt-6 flex flex-wrap gap-3"><Link href="/estates" className="btn-primary">See our estates</Link><Link href="/contact" className="btn-outline">Visit our office</Link></div>
        </div>
        <div className="relative aspect-[4/3] flex-[1_1_420px] overflow-hidden rounded-3xl"><Image src="/img/sunset.jpg" alt="Heirs Garden at dusk" fill sizes="600px" className="object-cover" /></div>
      </div>
      <div className="mt-14 grid gap-5 md:grid-cols-3">
        {[["Documented land", "Estates with title on record, surveyed plots and receipts for every payment."], ["Flexible payment", "Outright or monthly plans, tracked in your account."], ["Built by us", "We deliver the roads, drainage and homes in our estates."]].map(([t, d]) => (
          <div key={t} className="card p-6"><h2 className="text-lg font-bold text-forest">{t}</h2><p className="mt-1 text-muted">{d}</p></div>
        ))}
      </div>
    </div>
  );
}
