import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "3D tours", description: "Fly over Heirs Garden, tap any plot, walk the streets and step inside the homes." };

const tours = [
  { href: "/tour/index.html", title: "Heirs Garden estate map", body: "Fly over all 853 surveyed plots. Tap a plot for its size, or press Walk to explore at street level." },
  { href: "/tour/interior.html#det-0", title: "Inside the 4-bed detached duplex", body: "Walk the rooms and climb to the first floor." },
  { href: "/tour/interior.html#ter-0", title: "Inside a terrace", body: "Room by room through a terrace home." },
  { href: "/tour/interior.html#apt3-0", title: "Inside a 3-bed apartment", body: "Explore the apartment layout." },
  { href: "/tour/interior.html#mall-0", title: "Markjob Mall", body: "Four floors of shops, banking halls and the cinema, from the architect's plans." },
  { href: "/tour/interior.html#event-0", title: "Event centre", body: "The hall and its two floors." },
];

export default function Tour() {
  return (
    <div className="container-x py-14">
      <h1 className="text-[40px] font-extrabold text-forest">3D tours</h1>
      <p className="mt-2 max-w-2xl text-[17px] text-muted">Built from the estate layout and the architect&apos;s designs. Interiors are illustrations of the planned layouts.</p>
      <div className="mt-8 overflow-hidden rounded-3xl bg-forest">
        <iframe src="/tour/index.html" title="Heirs Garden 3D estate map" className="h-[520px] w-full border-0" allow="fullscreen" />
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tours.map((t) => (
          <a key={t.href} href={t.href} target="_blank" rel="noopener" className="card p-6 text-ink no-underline hover:border-teal">
            <h2 className="text-lg font-bold text-forest">{t.title}</h2>
            <p className="mt-2 text-[15px] text-muted">{t.body}</p>
            <span className="mt-3 inline-block font-bold text-teal-dark">Open →</span>
          </a>
        ))}
      </div>
      <p className="mt-8 text-[15px] text-muted">Seen a plot you like? <Link href="/estates/heirs-garden/invest" className="font-semibold text-forest">Reserve it</Link> using its plot number.</p>
    </div>
  );
}
