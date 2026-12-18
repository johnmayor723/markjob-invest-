import type { Metadata } from "next";
import Link from "next/link";
import { TourSwitcher } from "@/components/TourSwitcher";

export const metadata: Metadata = { title: "3D tours", description: "Fly over Heirs Garden, tap any plot, walk the streets and step inside the homes." };

export default function Tour() {
  return (
    <div className="container-x py-14 lg:py-20">
      <h1 className="text-forest">3D tours</h1>
      <p className="lead mb-10 mt-4 max-w-[60ch] text-muted">Built from the estate layout and the architect&apos;s designs. Interiors are illustrations of the planned layouts.</p>
      <TourSwitcher />
      <p className="mt-12 text-[17px] text-muted">Seen a plot you like? <Link href="/estates/heirs-garden/invest" className="font-semibold text-teal-dark">Reserve it</Link> using its plot number.</p>
    </div>
  );
}
