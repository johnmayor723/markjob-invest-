import Image from "next/image";
import Link from "next/link";
import { formatNaira } from "@markjob/shared";
import type { Estate } from "@/lib/types";
import { Status } from "./Status";

export function EstateCard({ estate }: { estate: Estate }) {
  return (
    <Link href={`/estates/${estate.slug}`} className="card group flex flex-col overflow-hidden text-ink no-underline">
      <div className="relative aspect-[4/3]">
        {estate.heroImage && <Image src={estate.heroImage} alt="" fill sizes="(min-width: 1024px) 380px, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
        <span className="absolute left-3.5 top-3.5"><Status value={estate.status} /></span>
        {estate.tourUrl && <span className="chip absolute right-3.5 top-3.5 bg-forest/90 text-white">3D tour</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-[22px] font-bold text-forest">{estate.name}</h3>
        <p className="text-[15px] text-muted">{estate.location}{estate.sizeAcres ? ` · ${estate.sizeAcres} acres` : ""}</p>
        <p className="text-[15px]">{estate.summary}</p>
        <p className="mt-auto pt-2 text-[15px] text-muted">
          {estate.initialDepositFrom ? (
            <>Initial deposit from <strong className="font-display text-[22px] text-forest">{formatNaira(estate.initialDepositFrom)}</strong></>
          ) : estate.status === "PLANNED" ? "Register your interest" : "Price on request"}
        </p>
      </div>
    </Link>
  );
}
