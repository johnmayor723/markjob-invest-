import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNaira } from "@markjob/shared";
import { apiOrNull } from "@/lib/api";
import type { Estate } from "@/lib/types";
import { Status } from "@/components/Status";
import { LeadForm } from "@/components/LeadForm";
import { fmtDate } from "@/lib/format";
import { WHATSAPP } from "@/lib/config";

interface Data { estate: Estate; plotStats: Record<string, number>; availableSizes: { sizeSqm: number; count: number }[] }
const load = (slug: string) => apiOrNull<Data>(`/v1/estates/${encodeURIComponent(slug)}`, { auth: false });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await load((await params).slug);
  return d ? { title: d.estate.name, description: d.estate.summary, openGraph: { images: d.estate.heroImage ? [d.estate.heroImage] : [] } } : {};
}

export default async function EstatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await load(slug);
  if (!d) notFound();
  const { estate, plotStats, availableSizes } = d;
  const totalPlots = Object.values(plotStats).reduce((a, b) => a + b, 0);
  const land = estate.propertyTypes.find((p) => p.kind === "LAND");
  const homes = estate.propertyTypes.filter((p) => p.kind !== "LAND");
  const gallery = [estate.heroImage, ...estate.gallery].filter(Boolean).slice(0, 5) as string[];
  const sizes = availableSizes.length ? `${availableSizes[0].sizeSqm}–${availableSizes[availableSizes.length - 1].sizeSqm} m²` : null;
  const canInvest = estate.propertyTypes.some((p) => p.price !== null) && estate.status !== "PLANNED";

  return (
    <div className="pb-6">
      <div className="container-x pt-7">
        <p className="text-sm text-muted"><Link href="/" className="text-forest no-underline">Home</Link> / <Link href="/estates" className="text-forest no-underline">Estates</Link> / {estate.name}</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
          <div>
            <Status value={estate.status} />
            <h1 className="mt-3 text-[38px] font-extrabold leading-tight text-forest md:text-[52px]">{estate.name}</h1>
            <p className="mt-2 text-lg text-muted">{[estate.location, estate.sizeAcres && `${estate.sizeAcres} acres`, estate.titleDocument].filter(Boolean).join(" · ")}</p>
          </div>
          {estate.brochureUrl && <a href={estate.brochureUrl} className="btn-outline">Download brochure</a>}
        </div>
      </div>

      <section aria-label="Gallery" className="container-x mt-7 grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-[230px_230px]">
        {gallery.map((src, i) => (
          <div key={src} className={`relative overflow-hidden rounded-2xl ${i === 0 ? "col-span-2 row-span-2 aspect-[4/3] md:aspect-auto" : "aspect-[4/3] md:aspect-auto"}`}>
            <Image src={src} alt="" fill sizes={i === 0 ? "(min-width: 768px) 600px, 100vw" : "300px"} className="object-cover" priority={i === 0} />
          </div>
        ))}
      </section>
      <p className="container-x mt-2 text-xs text-muted">Artist&apos;s impressions</p>

      <div className="container-x mt-10 flex flex-wrap items-start gap-10">
        <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-14">
          <section>
            <h2 className="mb-3 text-[30px] font-bold text-forest">About the estate</h2>
            {estate.description.split("\n\n").map((p) => <p key={p.slice(0, 20)} className="mb-4 text-[17px] leading-relaxed text-[#2c3c34]">{p}</p>)}
            <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ["Plot sizes", sizes ?? "—"],
                ["Total plots", totalPlots ? String(totalPlots) : "—"],
                ["Available now", plotStats.AVAILABLE !== undefined ? String(plotStats.AVAILABLE) : "—"],
                ["Title", estate.titleDocument ?? "—"],
              ].map(([k, v]) => (
                <div key={k} className="card p-4"><dt className="text-[13px] text-muted">{k}</dt><dd className="mt-1 text-lg font-bold text-forest">{v}</dd></div>
              ))}
            </dl>
          </section>

          {estate.tourUrl && (
            <section>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <h2 className="text-[30px] font-bold text-forest">Explore in 3D</h2>
                <a href={estate.tourUrl} target="_blank" rel="noopener" className="btn-outline">Open full screen</a>
              </div>
              <div className="relative h-[460px] overflow-hidden rounded-3xl bg-forest">
                <iframe src={estate.tourUrl} title={`3D tour of ${estate.name}`} loading="lazy" className="h-full w-full border-0" allow="fullscreen" />
              </div>
              <p className="mt-2 text-sm text-muted">Tap a plot to see its number and size, or press Walk to explore the streets. To check a plot is still free, choose it on the Invest page.</p>
            </section>
          )}

          {(land || homes.length > 0) && (
            <section>
              <h2 className="mb-4 text-[30px] font-bold text-forest">What you can buy</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {estate.propertyTypes.map((pt) => (
                  <article key={pt.id} className="card overflow-hidden">
                    {pt.image && <div className="relative aspect-[3/2]"><Image src={pt.image} alt="" fill sizes="300px" className="object-cover" /></div>}
                    <div className="p-4">
                      <h3 className="text-[17px] font-bold text-forest">{pt.name}</h3>
                      <p className="mt-1 text-sm text-muted">
                        {pt.price === null ? "Price on request" : pt.kind === "LAND" ? `${formatNaira(pt.price)} per m²` : `From ${formatNaira(pt.price)}`}
                      </p>
                      {pt.price !== null && estate.status !== "PLANNED" && (
                        <Link href={`/estates/${estate.slug}/invest?type=${pt.id}`} className="mt-3 inline-block text-sm font-bold text-teal-dark no-underline">Choose this →</Link>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {estate.amenities.length > 0 && (
            <section>
              <h2 className="mb-4 text-[30px] font-bold text-forest">On the estate</h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {estate.amenities.map((a) => <li key={a} className="card p-4 text-[15px]">{a}</li>)}
              </ul>
            </section>
          )}

          {estate.updates && estate.updates.length > 0 && (
            <section>
              <h2 className="mb-4 text-[30px] font-bold text-forest">Latest from site</h2>
              <ul className="flex flex-col gap-3">
                {estate.updates.map((u) => (
                  <li key={u.id} className="card p-5"><p className="text-sm text-muted">{fmtDate(u.publishedAt)}</p><h3 className="mt-1 font-bold text-forest">{u.title}</h3><p className="mt-1 text-[15px]">{u.body}</p></li>
                ))}
              </ul>
            </section>
          )}

          {estate.mapQuery && (
            <section>
              <h2 className="mb-4 text-[30px] font-bold text-forest">Location</h2>
              <iframe title={`Map of ${estate.name}`} loading="lazy" className="h-[340px] w-full rounded-2xl border-0" src={`https://maps.google.com/maps?q=${encodeURIComponent(estate.mapQuery)}&z=12&output=embed`} />
            </section>
          )}

          <section id="visit">
            <h2 className="mb-4 text-[30px] font-bold text-forest">Book a free site visit</h2>
            <div className="card p-6"><LeadForm estateSlug={estate.slug} /></div>
          </section>
        </div>

        <aside className="card sticky top-6 flex min-w-0 flex-[1_1_320px] flex-col gap-4 p-7 shadow-[0_24px_60px_#0d2e2214]">
          <h2 className="text-[22px] font-bold text-forest">Invest in {estate.name.replace(/ Estate$/, "")}</h2>
          {estate.initialDepositFrom && (
            <div><p className="text-sm text-muted">Initial deposit from</p><p className="font-display text-[34px] font-extrabold text-forest">{formatNaira(estate.initialDepositFrom)}</p></div>
          )}
          {estate.plans && estate.plans.length > 0 && (
            <ul className="flex flex-col gap-2 text-[15px]">
              {estate.plans.map((p) => (
                <li key={p.id} className="flex justify-between rounded-xl bg-sand-2 px-4 py-3">
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-muted">{p.months ? `${p.depositPercent}% deposit` : "One payment"}</span>
                </li>
              ))}
            </ul>
          )}
          {canInvest ? (
            <Link href={`/estates/${estate.slug}/invest`} className="btn-primary py-4 text-base">Invest now</Link>
          ) : (
            <p className="rounded-xl bg-mint p-4 text-[15px] text-teal-ink">Prices are on request. Book a visit or message us and sales will send the current price list.</p>
          )}
          <a href="#visit" className="btn-outline py-4">Book a site visit</a>
          <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hello Markjob, I'm interested in ${estate.name}.`)}`} target="_blank" rel="noopener noreferrer" className="text-center font-semibold text-forest">Ask on WhatsApp</a>
          <p className="text-[13px] leading-relaxed text-muted">You&apos;ll open an investor account and verify your ID before paying. Every payment is receipted in your account.</p>
        </aside>
      </div>
    </div>
  );
}
