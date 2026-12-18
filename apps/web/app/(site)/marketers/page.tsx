import Link from "next/link";
import type { Metadata } from "next";
import { getUser } from "@/lib/session";
import { MarketerApplyForm } from "./form";

export const metadata: Metadata = { title: "Become a Markjob marketer", description: "Earn commission selling land and homes at Markjob's estates on the Lagos–Badagry Expressway." };

const STEPS: [string, string][] = [
  ["Apply", "Create your marketer account below. It takes two minutes."],
  ["Get verified", "Upload your ID, add the bank account for your commission and accept the marketer agreement."],
  ["Get approved", "Our team reviews your account, usually within two working days."],
  ["Share and earn", "Share your personal link. Every payment your clients make earns you commission, and you can track it all in your sales portal."],
];

export default async function Marketers() {
  const user = await getUser();
  return (
    <>
      <section className="bg-forest py-16 text-white lg:py-20">
        <div className="container-x">
          <h1 className="max-w-[18ch]">Earn by connecting buyers to documented land</h1>
          <p className="lead mt-5 max-w-[60ch] text-on-forest">Sell plots and homes at Heirs Garden and our other estates. Your clients pay Markjob directly; you earn commission on every payment they make, and see it all in one place.</p>
        </div>
      </section>
      <div className="container-x grid gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-20">
        <section>
          <h2 className="h-section text-forest">How it works</h2>
          <ol className="rows mt-8">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-4 py-5">
                <span aria-hidden className="h-item w-8 shrink-0 tabular-nums text-teal-dark">{i + 1}</span>
                <div><h3 className="h-item text-forest">{t}</h3><p className="mt-1 text-[17px] leading-relaxed text-muted">{d}</p></div>
              </li>
            ))}
          </ol>
          <div className="mt-12">
            <h3 className="h-item text-forest">What you get</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[17px] leading-relaxed">
              <li>Commission on each confirmed client payment, outright or instalment</li>
              <li>A sales portal with your clients, sales, plot availability and commission</li>
              <li>Brochures, prices and site inspection support from the Markjob team</li>
            </ul>
            <p className="mt-3 text-sm text-amber-ink">Commission rates: to be confirmed by Markjob.</p>
          </div>
          <p className="mt-6 text-sm">Looking for a salaried job instead? See <Link href="/careers" className="font-semibold text-forest">open roles</Link>.</p>
        </section>
        <aside className="card h-fit p-6">
          <h2 className="h-item text-forest">Apply to be a marketer</h2>
          {user ? (
            <p className="mt-3 text-sm">You&apos;re signed in as {user.firstName}. {user.role === "MARKETER" ? <Link href="/agent" className="font-semibold text-forest">Go to your sales portal</Link> : "To sell with this account, contact Markjob and we'll set it up for you."}</p>
          ) : <MarketerApplyForm />}
        </aside>
      </div>
    </>
  );
}
