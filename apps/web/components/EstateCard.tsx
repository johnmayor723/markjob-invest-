import Image from "next/image";
import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import type { Estate } from "@/lib/types";
import { Status } from "./Status";

export function EstateCard({ estate, as: Heading = "h3", priority }: { estate: Estate; as?: "h2" | "h3"; priority?: boolean }) {
  return (
    <Link href={`/estates/${estate.slug}`} className="group grid items-center gap-6 text-ink no-underline md:grid-cols-12 md:gap-8">
      <div className="relative aspect-[16/10] bg-sand-2 md:col-span-7">
        {estate.heroImage && <Image src={estate.heroImage} alt="" fill priority={priority} sizes="(min-width: 768px) 700px, 100vw" className="object-cover" />}
      </div>
      <div className="md:col-span-5">
        <Status value={estate.status} />
        <Heading className="h-section mt-4 text-forest group-hover:underline">{estate.name}</Heading>
        <p className="mt-3 text-muted">{estate.location}{estate.sizeAcres ? `, ${estate.sizeAcres} acres` : ""}</p>
        <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed">{estate.summary}</p>
        {estate.tourUrl && <p className="mt-3 text-muted">3D tour available</p>}
        <p className="mt-6 border-t border-line pt-4 text-muted">
          {estate.initialDepositFrom ? (
            <>Initial deposit from <strong className="block text-[28px] leading-tight text-forest">{formatNaira(estate.initialDepositFrom)}</strong></>
          ) : estate.status === "PLANNED" ? "Register your interest" : "Price on request"}
        </p>
      </div>
    </Link>
  );
}
