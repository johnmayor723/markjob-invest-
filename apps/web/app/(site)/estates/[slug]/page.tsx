import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNaira } from "@markjob/shared";
import { apiOrNull } from "@/lib/api";
import type { Estate } from "@/lib/types";
import { Status } from "@/components/Status";
import { LeadForm } from "@/components/LeadForm";
import { PlotMap } from "@/components/PlotMap";
import { fmtDate } from "@/lib/format";
import { loadPlan } from "@/lib/plots";
import { WHATSAPP } from "@/lib/config";

interface Data { estate: Estate; plotStats: Record<string, number>; availableSizes: { sizeSqm: number; count: number }[] }
const load = (slug: string) => apiOrNull<Data>(`/v1/estates/${encodeURIComponent(slug)}`, { auth: false });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await load((await params).slug);
  return d ? { title: d.estate.name, description: d.estate.summary, openGraph: { images: d.estate.heroImage ? [d.estate.heroImage] : [] } } : {};
}

export default async function EstatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [d, plan] = await Promise.all([load(slug), loadPlan(slug)]);
  if (!d) notFound();
  const { estate, plotStats, availableSizes } = d;
  const totalPlots = Object.values(plotStats).reduce((a, b) => a + b, 0);
  const land = estate.propertyTypes.find((p) => p.kind === "LAND");
  const homes = estate.propertyTypes.filter((p) => p.kind !== "LAND");
  const gallery = [estate.heroImage, ...estate.gallery].filter(Boolean).slice(0, 5) as string[];
  const sizes = availableSizes.length ? `${availableSizes[0].sizeSqm}–${availableSizes[availableSizes.length - 1].sizeSqm} m²` : null;
  const canInvest = estate.propertyTypes.some((p) => p.price !== null) && estate.status !== "PLANNED";

  return (
    <div className="pb-24">
      <div className="container-x pt-7">
        <p className="text-sm text-muted"><Link href="/" className="text-teal-dark">Home</Link> / <Link href="/estates" className="text-teal-dark">Estates</Link> / {estate.name}</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
          <div>
            <Status value={estate.status} />
            <h1 className="mt-4 text-forest">{estate.name}</h1>
            <p className="lead mt-3 text-muted">{[estate.location, estate.sizeAcres && `${estate.sizeAcres} acres`, estate.titleDocument].filter(Boolean).join(", ")}</p>
          </div>
          {estate.brochureUrl && <a href={estate.brochureUrl} className="btn-outline">Download brochure</a>}
        </div>
      </div>

      <section aria-label="Gallery" className="container-x mt-7 grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-[230px_230px]">
        {gallery.map((src, i) => (
          <div key={src} className={`relative overflow-hidden ${i === 0 ? "col-span-2 row-span-2 aspect-[4/3] md:aspect-auto" : "aspect-[4/3] md:aspect-auto"}`}>
            <Image src={src} alt="" fill sizes={i === 0 ? "(min-width: 768px) 600px, 100vw" : "300px"} className="object-cover" priority={i === 0} />
          </div>
        ))}
      </section>
      <p className="container-x mt-2 text-xs text-muted">Artist&apos;s impressions</p>

      <div className="container-x mt-14 flex flex-wrap items-start gap-14">
        <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-20">
          <section>
            <h2 className="h-section mb-5 text-forest">About the estate</h2>
            {estate.description.split("\n\n").map((p) => <p key={p.slice(0, 20)} className="prose-copy mb-4">{p}</p>)}
            <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-5 border-t border-forest pt-5 md:grid-cols-4">
              {[
                ["Plot sizes", sizes ?? "—"],
                ["Total plots", totalPlots ? String(totalPlots) : "—"],
                ["Available now", plotStats.AVAILABLE !== undefined ? String(plotStats.AVAILABLE) : "—"],
                ["Title", estate.titleDocument ?? "—"],
              ].map(([k, v]) => (
                <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="h-item mt-1 text-forest">{v}</dd></div>
              ))}
            </dl>
          </section>

          {plan && (
            <section>
              <h2 className="h-section mb-6 text-forest">Pick your plot</h2>
              <PlotMap plan={plan} slug={estate.slug} start={214} />
            </section>
          )}

          {estate.tourUrl && (
            <section>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <h2 className="h-section text-forest">Explore in 3D</h2>
                <a href={estate.tourUrl} target="_blank" rel="noopener" className="btn-outline">Open full screen</a>
              </div>
              <div className="relative h-[520px] bg-forest">
                <iframe src={estate.tourUrl} title={`3D tour of ${estate.name}`} loading="lazy" className="h-full w-full border-0" allow="fullscreen" />
              </div>
              <p className="mt-3 text-muted">Tap a plot to see its number and size, or press Walk to explore the streets. To check a plot is still free, choose it on the Invest page.</p>
            </section>
          )}

          {(land || homes.length > 0) && (
            <section>
              <h2 className="h-section mb-6 text-forest">What you can buy</h2>
              <ul className="rows">
                {estate.propertyTypes.map((pt) => (
                  <li key={pt.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
                    {pt.image && <div className="relative aspect-[3/2] w-full sm:w-[200px]"><Image src={pt.image} alt="" fill sizes="(min-width: 640px) 200px, 100vw" className="object-cover" /></div>}
                    <div className="min-w-0 flex-1 basis-[180px]">
                      <h3 className="h-item text-forest">{pt.name}</h3>
                      <p className="mt-1 text-muted">
                        {pt.price === null ? "Price on request" : pt.kind === "LAND" ? `${formatNaira(pt.price)} per m²` : `From ${formatNaira(pt.price)}`}
                      </p>
                    </div>
                    {pt.price !== null && estate.status !== "PLANNED" && (
                      <Link href={`/estates/${estate.slug}/invest?type=${pt.id}`} className="btn-outline">Choose this</Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {estate.amenities.length > 0 && (
            <section>
              <h2 className="h-section mb-6 text-forest">On the estate</h2>
              <ul className="rows">
                {estate.amenities.map((a) => <li key={a} className="py-4 text-[17px]">{a}</li>)}
              </ul>
            </section>
          )}

          {estate.updates && estate.updates.length > 0 && (
            <section>
              <h2 className="h-section mb-6 text-forest">Latest from site</h2>
              <ul className="rows">
                {estate.updates.map((u) => (
                  <li key={u.id} className="py-5"><p className="text-sm text-muted">{fmtDate(u.publishedAt)}</p><h3 className="mt-1 font-bold text-forest">{u.title}</h3><p className="mt-1 text-[15px]">{u.body}</p></li>
                ))}
              </ul>
            </section>
          )}

          {estate.mapQuery && (
            <section>
              <h2 className="h-section mb-6 text-forest">Location</h2>
              <iframe title={`Map of ${estate.name}`} loading="lazy" className="h-[400px] w-full border-0" src={`https://maps.google.com/maps?q=${encodeURIComponent(estate.mapQuery)}&z=12&output=embed`} />
            </section>
          )}

          <section id="visit">
            <h2 className="h-section mb-6 text-forest">Book a free site visit</h2>
            <LeadForm estateSlug={estate.slug} />
          </section>
        </div>

        <aside className="card sticky top-6 flex min-w-0 flex-[1_1_320px] flex-col gap-5 p-7">
          <h2 className="h-item text-forest">Invest in {estate.name.replace(/ Estate$/, "")}</h2>
          {estate.initialDepositFrom && (
            <div><p className="text-sm text-muted">Initial deposit from</p><p className="text-[34px] font-bold leading-tight text-forest">{formatNaira(estate.initialDepositFrom)}</p></div>
          )}
          {estate.plans && estate.plans.length > 0 && (
            <ul className="rows">
              {estate.plans.map((p) => (
                <li key={p.id} className="flex justify-between py-3">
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
