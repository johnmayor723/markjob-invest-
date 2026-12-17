import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { LABELS } from "@markjob/shared";
import { apiOrNull } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import type { Job } from "@/lib/careers";
import { ApplyForm } from "./ApplyForm";

const get = (slug: string) => apiOrNull<{ job: Job }>(`/v1/careers/${encodeURIComponent(slug)}`, { auth: false });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await get((await params).slug);
  return d ? { title: `${d.job.title} · Careers`, description: d.job.summary } : { title: "Role not found" };
}

/** Plain-text description: blank lines split paragraphs, lines starting "- " become bullets. */
function Description({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-3">
      {text.split(/\n\s*\n/).map((block, i) => {
        const lines = block.split("\n");
        const bullets = lines.filter((l) => l.trim().startsWith("- "));
        const rest = lines.filter((l) => !l.trim().startsWith("- "));
        return (
          <div key={i}>
            {rest.length > 0 && <p className={bullets.length && rest.length === 1 ? "font-bold" : ""}>{rest.join(" ")}</p>}
            {bullets.length > 0 && <ul className="mt-1 list-disc pl-5">{bullets.map((b, j) => <li key={j}>{b.trim().slice(2)}</li>)}</ul>}
          </div>
        );
      })}
    </div>
  );
}

export default async function JobPage({ params }: { params: Promise<{ slug: string }> }) {
  const d = await get((await params).slug);
  if (!d) notFound();
  const j = d.job;
  return (
    <div className="container-x grid gap-8 py-14 lg:grid-cols-[1fr_420px]">
      <article>
        <p className="text-sm"><Link href="/careers" className="text-forest no-underline">← All roles</Link></p>
        <h1 className="mt-3 text-[36px] font-extrabold leading-tight text-forest">{j.title}</h1>
        <p className="mt-2 text-muted">{j.department} · {j.location} · {LABELS[j.type] ?? j.type}{j.closesAt ? ` · closes ${fmtDate(j.closesAt, "long")}` : ""}</p>
        <p className="mt-5 text-lg">{j.summary}</p>
        <div className="mt-6"><Description text={j.description ?? ""} /></div>
      </article>
      <aside className="card h-fit p-6">
        <h2 className="text-xl font-extrabold text-forest">Apply for this role</h2>
        <ApplyForm slug={j.slug} />
      </aside>
    </div>
  );
}
