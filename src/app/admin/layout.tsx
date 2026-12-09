import type { ReactNode } from "react";
import { SubNav } from "@/components/sub-nav";
import { requireAdmin } from "@/lib/auth";
import { getAdminStats } from "@/lib/data";
import { getI18n } from "@/lib/i18n";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const [{ t }, stats] = await Promise.all([getI18n(), getAdminStats()]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <p className="text-xs font-semibold tracking-wider text-gold-600 uppercase">{t.admin.eyebrow}</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t.admin.title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {t.admin.signedInAs} <span className="font-medium text-slate-700">{admin.email}</span>
        </p>
      </div>
      <SubNav
        links={[
          { href: "/admin", label: t.admin.navOverview, exact: true },
          { href: "/admin/proofs", label: t.admin.navProofs, badge: stats.pendingProofs },
          { href: "/admin/withdrawals", label: t.admin.navWithdrawals, badge: stats.pendingWithdrawals },
          { href: "/admin/deals", label: t.admin.navDeals },
          { href: "/admin/stores", label: t.admin.navStores },
          { href: "/admin/wallets", label: t.admin.navWallets },
          { href: "/admin/users", label: t.admin.navUsers },
          { href: "/admin/emails", label: t.admin.navEmails },
          { href: "/admin/branding", label: t.admin.navLogo },
          { href: "/admin/settings", label: t.admin.navSettings },
        ]}
      />
      <div className="mt-6">{children}</div>
    </div>
  );
}
