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
      <section className="bg-forest py-16 text-white">
        <div className="container-x max-w-3xl">
          <p className="eyebrow text-teal">Independent marketers</p>
          <h1 className="mt-2 text-[40px] font-extrabold leading-tight">Earn by connecting buyers to documented land</h1>
          <p className="mt-3 text-lg text-[#d7e6df]">Sell plots and homes at Heirs Garden and our other estates. Your clients pay Markjob directly; you earn commission on every payment they make, and see it all in one place.</p>
        </div>
      </section>
      <div className="container-x grid gap-10 py-14 lg:grid-cols-[1fr_460px]">
        <section>
          <h2 className="text-2xl font-extrabold text-forest">How it works</h2>
          <ol className="mt-5 flex flex-col gap-4">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teal font-bold text-white">{i + 1}</span>
                <div><p className="font-bold">{t}</p><p className="text-muted">{d}</p></div>
              </li>
            ))}
          </ol>
          <div className="card mt-8 p-5">
            <h3 className="font-bold text-forest">What you get</h3>
            <ul className="mt-2 list-disc pl-5">
              <li>Commission on each confirmed client payment, outright or instalment</li>
              <li>A sales portal with your clients, sales, plot availability and commission</li>
              <li>Brochures, prices and site inspection support from the Markjob team</li>
            </ul>
            <p className="mt-3 text-sm text-amber-ink">Commission rates: to be confirmed by Markjob.</p>
          </div>
          <p className="mt-6 text-sm">Looking for a salaried job instead? See <Link href="/careers" className="font-semibold text-forest">open roles</Link>.</p>
        </section>
        <aside className="card h-fit p-6">
          <h2 className="text-xl font-extrabold text-forest">Apply to be a marketer</h2>
          {user ? (
            <p className="mt-3 text-sm">You&apos;re signed in as {user.firstName}. {user.role === "MARKETER" ? <Link href="/agent" className="font-semibold text-forest">Go to your sales portal</Link> : "To sell with this account, contact Markjob and we'll set it up for you."}</p>
          ) : <MarketerApplyForm />}
        </aside>
      </div>
    </>
  );
}
