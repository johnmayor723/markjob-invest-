import Link from "next/link";
import type { Metadata } from "next";
import { LABELS } from "@markjob/shared";
import { api } from "@/lib/api";
import type { Job } from "@/lib/careers";

export const metadata: Metadata = { title: "Careers", description: "Work with Markjob Real Estate: open roles in sales, construction and operations, and independent marketer opportunities." };
export const revalidate = 300;

export default async function Careers() {
  const { jobs } = await api<{ jobs: Job[] }>("/v1/careers", { auth: false });
  return (
    <>
      <section className="bg-forest py-16 text-white">
        <div className="container-x max-w-3xl">
          <p className="eyebrow text-teal">Careers</p>
          <h1 className="mt-2 text-[40px] font-extrabold leading-tight">Build homes and communities with us</h1>
          <p className="mt-3 text-lg text-[#d7e6df]">We&apos;re growing estates on the Lagos–Badagry Expressway and need people who care about doing property right.</p>
        </div>
      </section>
      <div className="container-x grid gap-8 py-14 lg:grid-cols-[1fr_340px]">
        <section>
          <h2 className="text-2xl font-extrabold text-forest">Open roles</h2>
          <ul className="mt-5 flex flex-col gap-3">
            {jobs.map((j) => (
              <li key={j.id}>
                <Link href={`/careers/${j.slug}`} className="card block p-5 text-ink no-underline hover:border-teal">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-forest">{j.title}</h3>
                    <span className="chip bg-mint text-teal-dark">{LABELS[j.type] ?? j.type}</span>
                  </div>
                  <p className="text-sm text-muted">{j.department} · {j.location}</p>
                  <p className="mt-2">{j.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
          {jobs.length === 0 && <p className="mt-4 text-muted">There are no open roles right now. Check back soon, or become an independent marketer.</p>}
        </section>
        <aside className="card h-fit bg-mint p-6">
          <h2 className="text-xl font-extrabold text-forest">Sell for Markjob, on your own schedule</h2>
          <p className="mt-2">Independent marketers earn commission on every payment their clients make. No office hours, no targets to start.</p>
          <Link href="/marketers" className="btn-primary mt-4 no-underline">Become a marketer</Link>
        </aside>
      </div>
    </>
  );
}
