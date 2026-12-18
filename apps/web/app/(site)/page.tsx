import Image from "next/image";
import Link from "next/link";
import { api } from "@/lib/api";
import { loadPlan } from "@/lib/plots";
import type { Estate } from "@/lib/types";
import { EstateCard } from "@/components/EstateCard";
import { PlotMap } from "@/components/PlotMap";
import { CONTACT, WHATSAPP } from "@/lib/config";

export const revalidate = 60;

const facts = [
  ["Global C of O", "Title over the whole Heirs Garden estate"],
  [CONTACT.rc, "Registered with the CAC"],
  ["Every stage on record", "Construction updates in your account"],
  ["Plots from 300 m²", "Pay outright or over 6 to 12 months"],
];

const steps = [
  ["Pick a plot or home", "Choose on the estate map, then pick a payment plan."],
  ["Sign and pay the deposit", "Accept your offer online and pay by card, transfer or USSD."],
  ["Pay as you go", "Spread the balance over months, with reminders and a receipt for every payment."],
  ["Watch it grow", "Track value, balance and construction, then download your title documents."],
];

export default async function Home() {
  const [{ estates }, plan] = await Promise.all([
    api<{ estates: Estate[] }>("/v1/estates", { auth: false }).catch(() => ({ estates: [] as Estate[] })),
    loadPlan("heirs-garden"),
  ]);
  return (
    <>
      <section className="bg-sand-2">
        <div className="container-x grid items-center gap-10 py-12 lg:grid-cols-12 lg:gap-8 lg:py-14">
          <div className="min-w-0 lg:col-span-5">
            <h1 className="h-hero text-forest">Own land you can watch grow</h1>
            <p className="lead mt-6 max-w-[36ch] text-prose">Buy a documented plot, pay in instalments and track everything from one account.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/estates" className="btn-primary px-6 py-3.5 text-base">Explore estates</Link>
              <Link href="/tour" className="btn-outline px-6 py-3.5 text-base">Walk through in 3D</Link>
            </div>
          </div>
          <div className="min-w-0 lg:col-span-7 xl:-mr-12">
            {plan ? <PlotMap plan={plan} slug="heirs-garden" start={214} /> : (
              <div className="relative aspect-[16/10]"><Image src="/img/gate.jpg" alt="The Heirs Garden estate gate at sunset, artist's impression" fill priority sizes="(min-width: 1024px) 700px, 100vw" className="object-cover" /></div>
            )}
          </div>
        </div>
      </section>

      <section aria-label="Why Markjob" className="bg-plot">
        <dl className="container-x grid gap-x-8 gap-y-6 py-9 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(([a, b]) => (
            <div key={a}><dt className="h-item text-forest">{a}</dt><dd className="mt-1 text-[15px] text-muted">{b}</dd></div>
          ))}
        </dl>
      </section>

      <section className="container-x py-20 lg:py-32">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="h-section text-forest">Estates open for investment</h2>
            <p className="lead mt-3 text-muted">Land, homes and commercial space from Markjob.</p>
          </div>
          <Link href="/estates" className="py-2 font-semibold text-teal-dark">See all estates</Link>
        </div>
        <div className="flex flex-col gap-16">
          {estates.map((e) => <EstateCard key={e.id} estate={e} />)}
        </div>
      </section>

      <section className="bg-forest text-white">
        <div className="grid lg:grid-cols-12">
          <div className="relative aspect-[16/10] min-w-0 lg:order-2 lg:col-span-8 lg:aspect-auto lg:min-h-[620px]">
            <Image src="/img/living.jpg" alt="Living room inside a 4-bedroom duplex, artist's impression" fill sizes="(min-width: 1024px) 960px, 100vw" className="object-cover" />
          </div>
          <div className="flex min-w-0 flex-col justify-center px-5 py-14 md:px-8 lg:col-span-4 lg:pl-[max(2rem,calc((100vw-1240px)/2+2rem))] lg:pr-10">
            <h2 className="h-section">Walk the streets before you buy</h2>
            <p className="lead mt-5 text-on-forest">Fly over the surveyed layout in 3D, tap any of the 853 plots to see its size, then step inside the homes.</p>
            <Link href="/tour" className="btn-primary mt-8 self-start px-6 py-3.5 text-base">Open the 3D tour</Link>
          </div>
        </div>
      </section>

      <section className="container-x grid gap-10 py-20 lg:grid-cols-12 lg:gap-8 lg:py-36">
        <h2 className="h-section text-forest lg:col-span-4">How investing works</h2>
        <ol className="rows lg:col-span-8">
          {steps.map(([t, d], i) => (
            <li key={t} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 py-6 md:grid-cols-[4rem_minmax(0,5fr)_minmax(0,7fr)]">
              <span className="h-item tabular-nums text-teal-dark">{i + 1}</span>
              <h3 className="h-item text-forest">{t}</h3>
              <p className="col-start-2 text-[17px] leading-relaxed text-muted md:col-start-3">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-plot">
        <div className="container-x grid items-center gap-8 py-16 lg:grid-cols-12 lg:py-20">
          <div className="relative aspect-[16/9] lg:col-span-5">
            <Image src="/img/gate.jpg" alt="The Heirs Garden estate gate at sunset, artist's impression" fill sizes="(min-width: 1024px) 500px, 100vw" className="object-cover" />
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <h2 className="h-section text-forest">See Heirs Garden for yourself</h2>
            <p className="lead mt-4 text-muted">Book a free site inspection, or chat with sales on WhatsApp.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/contact?estate=heirs-garden" className="btn-dark px-6 py-3.5">Book a site visit</Link>
              <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="btn-outline px-6 py-3.5">WhatsApp 0702 585 2124</a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
