"use client";
// List-beside-panel layout adapted from "Feature 11" on 21st.dev (MIT, Mohammad Shehadeh, hirael.com).
import { useState } from "react";
import { TOURS } from "@/lib/tours";

export function TourSwitcher() {
  const [href, setHref] = useState(TOURS[0].href);
  const tour = TOURS.find((t) => t.href === href)!;
  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="min-w-0 lg:order-2 lg:col-span-8">
        <iframe key={href} src={href} title={tour.title} className="block h-[62svh] min-h-[380px] w-full border-0 bg-forest lg:h-[620px]" allow="fullscreen" />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-[52ch] text-muted">{tour.body}</p>
          <a href={href} target="_blank" rel="noopener" className="btn-outline">Open full screen</a>
        </div>
      </div>
      {/* Real links, so they still open with scripting off or in a new tab. */}
      <ul className="rows self-start lg:col-span-4">
        {TOURS.map((t) => (
          <li key={t.href}>
            <a href={t.href} aria-current={t.href === href ? "true" : undefined} className="tour-tab"
              onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); setHref(t.href); }}>
              {t.title}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
