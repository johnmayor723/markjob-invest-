import Link from "next/link";
import { getUser } from "@/lib/session";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";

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
    <header className="relative z-40 bg-forest text-white">
      <div className="container-x flex items-center gap-x-3 py-4 sm:gap-x-6">
        <span className="flex shrink-0 max-sm:[&_img]:h-7 max-sm:[&_img]:w-auto"><Logo height={36} /></span>
        <nav aria-label="Main" className="ml-auto hidden gap-6 text-[15px] lg:flex">
          {nav.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap py-2.5 text-on-forest no-underline hover:text-white hover:underline">{label}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <Link href={account ?? "/login"} className="inline-flex min-h-11 items-center px-1 font-semibold text-white no-underline sm:hidden">{account ? "Account" : "Login"}</Link>
          <Link href={account ?? "/login"} className="btn-ghost-light hidden sm:inline-flex">{account ? "My account" : "Investor login"}</Link>
          <Link href="/estates/heirs-garden" className="btn-primary hidden md:inline-flex">Invest now</Link>
          <MobileMenu items={[...nav, [account ?? "/login", account ? "My account" : "Investor login"], ["/estates/heirs-garden", "Invest now"]]} />
        </div>
      </div>
    </header>
  );
}
