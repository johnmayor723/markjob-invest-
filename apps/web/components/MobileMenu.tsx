"use client";
import Link from "next/link";
import { useRef } from "react";

export function MobileMenu({ items }: { items: string[][] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details ref={ref} className="site-menu lg:hidden" onKeyDown={(e) => { if (e.key === "Escape" && ref.current) { ref.current.open = false; ref.current.querySelector("summary")?.focus(); } }}>
      <summary className="btn-ghost-light max-sm:px-3">Menu</summary>
      <nav aria-label="Main">
        {items.map(([href, label]) => (
          <Link key={href} href={href} onClick={() => { if (ref.current) ref.current.open = false; }}>{label}</Link>
        ))}
      </nav>
    </details>
  );
}
