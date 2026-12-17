import Link from "next/link";
import { getUser } from "@/lib/session";
import { Logo } from "./Logo";

const nav = [
  ["/estates", "Estates"],
  ["/tour", "3D tours"],
  ["/how-it-works", "How investing works"],
  ["/about", "About us"],
  ["/blog", "Guides"],
  ["/careers", "Careers"],
];

export async function SiteHeader() {
  const user = await getUser();
  const account = user ? (user.role === "INVESTOR" ? "/portal" : "/admin") : null;
  return (
    <header className="bg-forest text-white">
      <div className="container-x flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
        <Logo />
        <nav aria-label="Main" className="order-3 -mx-3 flex w-full gap-1 overflow-x-auto text-[15px] lg:order-none lg:mx-0 lg:ml-auto lg:w-auto">
          {nav.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2.5 text-white/90 no-underline hover:text-white">
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex gap-2 lg:ml-0">
          {account ? (
            <Link href={account} className="btn-ghost-light">My account</Link>
          ) : (
            <Link href="/login" className="btn-ghost-light">Investor login</Link>
          )}
          <Link href="/estates/heirs-garden" className="btn-primary hidden sm:inline-flex">Invest now</Link>
        </div>
      </div>
    </header>
  );
}
