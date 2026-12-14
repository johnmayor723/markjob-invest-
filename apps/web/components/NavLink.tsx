"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children, exact }: { href: string; children: React.ReactNode; exact?: boolean }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(href + "/");
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={`whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[15px] no-underline ${active ? "bg-white/10 font-semibold text-white" : "text-[#d7e6df] hover:bg-white/5 hover:text-white"}`}>
      {children}
    </Link>
  );
}
