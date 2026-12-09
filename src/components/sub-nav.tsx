"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type SubNavLink = { href: string; label: string; exact?: boolean; badge?: number };

export function SubNav({ links }: { links: SubNavLink[] }) {
  const pathname = usePathname();
  return (
    <nav className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" aria-label="Section navigation">
      <div className="inline-flex min-w-max gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
        {links.map((link) => {
          const active = link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                active ? "bg-awn-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {link.label}
              {link.badge ? (
                <span className="ml-1.5 rounded-full bg-gold-500 px-1.5 py-px text-[10px] font-bold text-awn-950">{link.badge}</span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
