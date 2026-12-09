import Link from "next/link";
import type { ReactNode } from "react";
import { SubNav } from "@/components/sub-nav";
import { requireUser } from "@/lib/auth";
import { firstName } from "@/lib/format";
import { getI18n } from "@/lib/i18n";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard");
  const { t } = await getI18n();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{t.dash.eyebrow}</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t.dash.hi(firstName(user.name))}</h1>
        </div>
        <div className="flex gap-2">
          {user.role === "admin" ? (
            <Link href="/admin" className="btn btn-outline">
              {t.dash.adminConsole}
            </Link>
          ) : null}
          <Link href="/deals" className="btn btn-primary">
            {t.dash.shop}
          </Link>
        </div>
      </div>
      <SubNav
        links={[
          { href: "/dashboard", label: t.dash.navWallet, exact: true },
          { href: "/dashboard/proofs", label: t.dash.navProofs },
          { href: "/dashboard/withdraw", label: t.dash.navWithdraw },
          { href: "/dashboard/account", label: t.dash.navAccount },
        ]}
      />
      <div className="mt-6">{children}</div>
    </div>
  );
}
