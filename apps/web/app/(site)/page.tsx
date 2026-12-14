import Image from "next/image";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Estate } from "@/lib/types";
import { EstateCard } from "@/components/EstateCard";
import { CONTACT, WHATSAPP } from "@/lib/config";

export const revalidate = 60;

const steps = [
  ["Pick a plot or home", "Choose on the estate map, then pick a payment plan."],
  ["Sign and pay the deposit", "Accept your offer online and pay by card, transfer or USSD."],
  ["Pay as you go", "Spread the balance over months, with reminders and a receipt for every payment."],
  ["Watch it grow", "Track value, balance and construction, then download your title documents."],
];

export default async function Home() {
  const { estates } = await api<{ estates: Estate[] }>("/v1/estates", { auth: false }).catch(() => ({ estates: [] as Estate[] }));
  const heirs = estates.find((e) => e.slug === "heirs-garden");
  return (
    <>
      <section className="relative flex min-h-[620px] items-end overflow-hidden text-white">
        <Image src="/img/gate.jpg" alt="The Heirs Garden estate gate at sunset" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-forest/95 via-forest/70 to-forest/0" />
        <div className="container-x relative pb-16 pt-24">
          <p className="mb-4 font-semibold text-[#7fe0c4]">Heirs Garden Estate · Mowo, Lagos–Badagry Expressway</p>
          <h1 className="max-w-[13ch] text-[44px] font-extrabold leading-[1.04] md:text-[64px]">Own land you can watch grow</h1>
          <p className="mt-5 max-w-[520px] text-lg leading-relaxed text-[#e8f2ee]">
            Buy into documented estates, pay in instalments, and track your balance, your property&apos;s value and every stage of construction from one account.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/estates" className="btn-primary px-7 py-4 text-base">Explore estates</Link>
            <Link href="/tour" className="btn-ghost-light px-6 py-4 text-base">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor" /></svg>
              Walk through in 3D
            </Link>
          </div>
          <p className="mt-10 text-xs opacity-75">Artist&apos;s impression</p>
        </div>
      </section>

      <section aria-label="Why Markjob" className="border-b border-line bg-white">
        <div className="container-x grid grid-cols-2 gap-6 py-7 lg:grid-cols-4">
          {[
            ["Global C of O", "Title over the whole Heirs Garden estate"],
            [CONTACT.rc, "Registered with the CAC"],
            ["Every stage on record", "Construction updates in your account"],
            ["Part of Markjob Group", "Construction, granite, steel and property"],
          ].map(([a, b]) => (
            <div key={a}>
              <p className="font-display text-xl font-extrabold text-forest">{a}</p>
              <p className="mt-1 text-sm text-muted">{b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x pb-10 pt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[34px] font-bold leading-tight text-forest md:text-[42px]">Estates open for investment</h2>
            <p className="mt-2 text-[17px] text-muted">Land, homes and commercial space from Markjob.</p>
          </div>
          <Link href="/estates" className="font-bold text-forest no-underline">See all estates →</Link>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {estates.map((e) => <EstateCard key={e.id} estate={e} />)}
        </div>
      </section>

      <section className="container-x py-12">
        <div className="flex flex-wrap overflow-hidden rounded-[28px] bg-forest text-white">
          <div className="flex flex-[1_1_440px] flex-col justify-center gap-4 p-8 md:p-14">
            <p className="font-semibold text-[#7fe0c4]">3D tours</p>
            <h2 className="text-[32px] font-bold leading-tight md:text-[40px]">Walk the streets before you buy</h2>
            <p className="text-[17px] leading-relaxed text-[#d7e6df]">
              Fly over the surveyed layout, tap any of {heirs?.availablePlots !== undefined ? "the 853" : "853"} plots to see its size and whether it&apos;s still available, then step inside the homes.
            </p>
            <Link href="/tour" className="btn-primary mt-2 self-start">Open the 3D tour</Link>
          </div>
          <div className="relative min-h-[320px] flex-[1_1_480px]">
            <Image src="/img/living.jpg" alt="Living room inside a 4-bedroom duplex" fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="container-x py-12">
        <h2 className="mb-8 text-[34px] font-bold text-forest md:text-[42px]">How investing works</h2>
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([t, d], i) => (
            <li key={t} className="card p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mint font-display font-extrabold text-teal-dark">{i + 1}</span>
              <h3 className="mb-2 mt-4 text-lg font-bold text-forest">{t}</h3>
              <p className="text-[15px] leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-x py-12">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-teal p-8 md:p-14">
          <div className="flex-[1_1_420px]">
            <h2 className="text-[30px] font-bold leading-tight text-teal-ink md:text-[38px]">See Heirs Garden for yourself</h2>
            <p className="mt-3 text-[17px] text-[#0d3a2b]">Book a free site inspection, or chat with sales on WhatsApp.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/contact?estate=heirs-garden" className="btn-dark px-6 py-4">Book a site visit</Link>
            <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="btn bg-white px-6 py-4 text-forest">WhatsApp 0702 585 2124</a>
          </div>
        </div>
      </section>
    </>
  );
}
