"use client";

import Link from "next/link";
import { useState } from "react";
import { logoutAction } from "@/app/actions/auth";

type NavLink = { href: string; label: string };
type Labels = { open: string; close: string; wallet: string; admin: string; logout: string; login: string; join: string };

export function MobileNav({ links, user, labels }: { links: NavLink[]; user: { isAdmin: boolean; balance: string } | null; labels: Labels }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div>
      <button
        type="button"
        aria-label={open ? labels.close : labels.open}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {open ? (
        <div className="absolute inset-x-0 top-full border-b border-slate-200 bg-white px-4 pt-2 pb-5 shadow-lg">
          <nav className="flex flex-col" aria-label="Mobile">
            {links.map((link) => (
              <Link key={link.href} href={link.href} onClick={close} className="rounded-lg px-3 py-3 text-base font-medium text-slate-700 hover:bg-slate-50">
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 border-t border-slate-100 pt-4">
            {user ? (
              <div className="flex flex-col gap-2">
                <Link href="/dashboard" onClick={close} className="flex items-center justify-between rounded-xl bg-awn-50 px-4 py-3 text-awn-800">
                  <span className="text-sm font-medium">{labels.wallet}</span>
                  <span className="font-bold">{user.balance}</span>
                </Link>
                {user.isAdmin ? (
                  <Link href="/admin" onClick={close} className="btn btn-outline w-full">
                    {labels.admin}
                  </Link>
                ) : null}
                <form action={logoutAction}>
                  <button type="submit" className="btn btn-ghost w-full">
                    {labels.logout}
                  </button>
                </form>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={close} className="btn btn-outline">
                  {labels.login}
                </Link>
                <Link href="/register" onClick={close} className="btn btn-primary">
                  {labels.join}
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
