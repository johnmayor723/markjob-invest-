import Image from "next/image";
import Link from "next/link";
import { CONTACT } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-forest text-[#d7e6df]">
      <div className="container-x grid gap-10 py-14 text-sm leading-7 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image src="/img/logo-full.png" alt="Markjob Real Estate Ltd" width={149} height={96} />
          <p className="mt-4">Land, homes and estates on the Lagos–Badagry Expressway.</p>
        </div>
        <div>
          <p className="font-semibold text-white">Head office</p>
          <p>{CONTACT.head}</p>
          <p className="mt-3 font-semibold text-white">Branch</p>
          <p>{CONTACT.branch}</p>
        </div>
        <div>
          <p className="font-semibold text-white">Contact</p>
          <p>{CONTACT.phones.join(" · ")}</p>
          <p><a className="text-[#d7e6df]" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
        </div>
        <div>
          <p className="font-semibold text-white">Explore</p>
          <ul>
            <li><Link className="text-[#d7e6df]" href="/estates">Estates</Link></li>
            <li><Link className="text-[#d7e6df]" href="/how-it-works">How investing works</Link></li>
            <li><Link className="text-[#d7e6df]" href="/contact">Book a site visit</Link></li>
            <li><Link className="text-[#d7e6df]" href="/register">Open an investor account</Link></li>
            <li><Link className="text-[#d7e6df]" href="/marketers">Become a Markjob marketer</Link></li>
            <li><Link className="text-[#d7e6df]" href="/careers">Careers</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-x py-5 text-[13px] text-[#b9d3c9]">© {new Date().getFullYear()} Markjob Real Estate Ltd · {CONTACT.rc}</p>
      </div>
    </footer>
  );
}
