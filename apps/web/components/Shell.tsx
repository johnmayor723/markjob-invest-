import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { Logo } from "./Logo";
import { NavLink } from "./NavLink";
import { isBackOffice, isSeller, ROLE_LABELS, type AppRole } from "@markjob/shared";

export function Shell({ items, user, children, area }: { items: [string, string][]; user: { firstName: string; lastName: string; role: string }; children: React.ReactNode; area: "portal" | "admin" | "agent" }) {
  return (
    <div className="flex min-h-screen flex-col bg-sand-2 lg:flex-row">
      <nav aria-label={area === "admin" ? "Admin" : area === "agent" ? "Sales portal" : "Investor portal"} className={`${area === "admin" ? "bg-ink" : area === "agent" ? "bg-[#123c33]" : "bg-forest"} flex shrink-0 flex-col gap-1 px-4 py-5 text-white lg:sticky lg:top-0 lg:h-screen lg:w-[260px] lg:py-6`}>
        <div className="mb-3 flex items-center justify-between gap-3 px-2 lg:mb-6 lg:flex-col lg:items-start">
          <Logo height={34} href={`/${area}`} />
          {area !== "portal" && <span className="text-[13px] font-semibold text-[#b9d3c9]">{area === "admin" ? ROLE_LABELS[user.role as AppRole] ?? "Admin" : "Sales portal"}</span>}
        </div>
        <div className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:mx-0 lg:flex-col lg:overflow-visible">
          {items.map(([href, label]) => <NavLink key={href} href={href} exact={href === "/portal" || href === "/admin" || href === "/agent"}>{label}</NavLink>)}
          <form action={logoutAction} className="lg:hidden"><button className="whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[15px] text-[#d7e6df]">Sign out</button></form>
        </div>
        <div className="mt-auto hidden flex-col gap-1 border-t border-white/10 pt-4 text-sm lg:flex">
          <p className="px-3 text-white/70">{user.firstName} {user.lastName}</p>
          {isBackOffice(user.role) && area !== "admin" && <Link href="/admin" className="rounded-xl px-3 py-2 text-[#d7e6df] no-underline hover:bg-white/10">Back office</Link>}
          {isSeller(user.role) && area !== "agent" && <Link href="/agent" className="rounded-xl px-3 py-2 text-[#d7e6df] no-underline hover:bg-white/10">My sales</Link>}
          {area !== "portal" && user.role !== "MARKETER" && <Link href="/portal" className="rounded-xl px-3 py-2 text-[#d7e6df] no-underline hover:bg-white/10">Investor view</Link>}
          <Link href="/" className="rounded-xl px-3 py-2 text-[#d7e6df] no-underline hover:bg-white/10">Website</Link>
          <form action={logoutAction}><button className="w-full rounded-xl px-3 py-2 text-left text-[#d7e6df] hover:bg-white/10">Sign out</button></form>
        </div>
      </nav>
      <main id="main" className="min-w-0 flex-1 px-5 py-7 md:px-10 md:py-9">{children}</main>
    </div>
  );
}
