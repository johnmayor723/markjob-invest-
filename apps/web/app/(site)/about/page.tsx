import type { Metadata } from "next";
import Image from "next/image";
import { CONTACT } from "@/lib/config";

export const metadata: Metadata = { title: "About the group" };

export default function About() {
  return (
    <div className="container-x py-14">
      <div className="flex flex-wrap items-center gap-10">
        <div className="flex-[1_1_420px]">
          <h1 className="text-[40px] font-extrabold text-forest">About Markjob Group</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-[#2c3c34]">
            Markjob Real Estate Ltd ({CONTACT.rc}) develops and sells estates on the Lagos–Badagry Expressway. It is part of Markjob Group, alongside DGC-Markjob (construction, granite and steel) and Markjob Oil &amp; Gas, so the land, the materials and the building work come from one group.
          </p>
          <p className="mt-4 text-[17px] leading-relaxed text-[#2c3c34]">[GROUP HISTORY AND LEADERSHIP: TO BE SUPPLIED BY MARKJOB]</p>
        </div>
        <div className="relative aspect-[4/3] flex-[1_1_420px] overflow-hidden rounded-3xl"><Image src="/img/sunset.jpg" alt="Heirs Garden at dusk" fill sizes="600px" className="object-cover" /></div>
      </div>
      <div className="mt-14 grid gap-5 md:grid-cols-3">
        {[["Markjob Real Estate", "Estates, land and homes."], ["DGC-Markjob", "Construction, granite and steel."], ["Markjob Oil & Gas", "Energy services."]].map(([t, d]) => (
          <div key={t} className="card p-6"><h2 className="text-lg font-bold text-forest">{t}</h2><p className="mt-1 text-muted">{d}</p></div>
        ))}
      </div>
    </div>
  );
}
