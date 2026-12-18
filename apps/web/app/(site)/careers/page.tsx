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
      <section className="bg-forest py-16 text-white lg:py-20">
        <div className="container-x">
          <h1 className="max-w-[18ch]">Build homes and communities with us</h1>
          <p className="lead mt-5 max-w-[60ch] text-on-forest">We&apos;re growing estates on the Lagos–Badagry Expressway and need people who care about doing property right.</p>
        </div>
      </section>
      <div className="container-x grid gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-20 lg:pb-28">
        <section>
          <h2 className="h-section text-forest">Open roles</h2>
          <ul className="rows mt-8">
            {jobs.map((j) => (
              <li key={j.id}>
                <Link href={`/careers/${j.slug}`} className="group block py-6 text-ink no-underline">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="h-item text-forest group-hover:underline">{j.title}</h3>
                    <span className="chip bg-mint text-teal-dark">{LABELS[j.type] ?? j.type}</span>
                  </div>
                  <p className="mt-1 text-muted">{j.department}, {j.location}</p>
                  <p className="mt-2">{j.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
          {jobs.length === 0 && <p className="mt-4 text-muted">There are no open roles right now. Check back soon, or become an independent marketer.</p>}
        </section>
        <aside className="h-fit bg-sand-2 p-7">
          <h2 className="h-item text-forest">Sell for Markjob, on your own schedule</h2>
          <p className="mt-2">Independent marketers earn commission on every payment their clients make. No office hours, no targets to start.</p>
          <Link href="/marketers" className="btn-primary mt-4 no-underline">Become a marketer</Link>
        </aside>
      </div>
    </>
  );
}
