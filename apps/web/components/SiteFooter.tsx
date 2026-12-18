import Image from "next/image";
import Link from "next/link";
import { CONTACT } from "@/lib/config";

const links = [
  ["/estates", "Estates"],
  ["/how-it-works", "How investing works"],
  ["/contact", "Book a site visit"],
  ["/register", "Open an investor account"],
  ["/marketers", "Become a Markjob marketer"],
  ["/careers", "Careers"],
  ["/login", "Staff login"],
];

export function SiteFooter() {
  return (
    <footer className="bg-forest text-on-forest">
      <div className="container-x grid gap-12 py-16 text-[15px] leading-7 md:grid-cols-12">
        <div className="md:col-span-4">
          <Image src="/img/logo-full.png" alt="Markjob Real Estate Ltd" width={149} height={96} />
          <p className="mt-5 max-w-[30ch]">Land, homes and estates on the Lagos–Badagry Expressway.</p>
          <p className="mt-5">
            {CONTACT.phones.map((p) => <a key={p} className="block w-fit py-1 text-white" href={`tel:${p.replace(/\s/g, "")}`}>{p}</a>)}
            <a className="block w-fit py-1 text-white" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
          </p>
        </div>
        <div className="md:col-span-4">
          <p className="font-semibold text-white">Head office</p>
          <p className="max-w-[34ch]">{CONTACT.head}</p>
          <p className="mt-5 font-semibold text-white">Branch</p>
          <p className="max-w-[34ch]">{CONTACT.branch}</p>
        </div>
        <ul className="md:col-span-4">
          {links.map(([href, label]) => <li key={href}><Link className="inline-block py-1 text-on-forest no-underline hover:underline" href={href}>{label}</Link></li>)}
        </ul>
      </div>
      <div className="container-x">
        <p className="border-t border-forest-line py-5 text-sm text-on-forest-soft">© {new Date().getFullYear()} Markjob Real Estate Ltd, {CONTACT.rc}</p>
      </div>
    </footer>
  );
}
