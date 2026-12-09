import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, StatCard } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { OWNER_ADMIN_EMAIL } from "@/lib/config";
import { getAdminStats, listProofsAdmin, listWithdrawalsAdmin } from "@/lib/data";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.title };
}

export default async function AdminHomePage() {
  await requireAdmin();
  const [{ t, f }, stats, proofs, payouts] = await Promise.all([
    getI18n(),
    getAdminStats(),
    listProofsAdmin({ status: "pending", limit: 5 }),
    listWithdrawalsAdmin({ status: "pending", limit: 5 }),
  ]);
  const o = t.admin.ov;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard tone="green" label={o.pendingProofs} value={f.num(stats.pendingProofs)} hint={o.pendingProofsHint(f.taka(stats.pendingProofsAmount))} />
        <StatCard tone="gold" label={o.pendingWithdrawals} value={f.num(stats.pendingWithdrawals)} hint={o.pendingWithdrawalsHint(f.taka(stats.pendingWithdrawalsAmount))} />
        <StatCard label={o.members} value={f.num(stats.members)} hint={o.membersHint(f.num(stats.newMembers))} />
        <StatCard label={o.paidOut} value={f.taka(stats.paidOut)} hint={o.paidOutHint(f.taka(stats.cashbackCredited))} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold">{t.admin.navProofs}</h2>
            <Link href="/admin/proofs" className="text-sm font-semibold text-awn-700 hover:underline">
              {o.reviewAll}
            </Link>
          </div>
          {proofs.length ? (
            <ul className="divide-y divide-slate-100">
              {proofs.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{p.productTitle}</p>
                    <p className="truncate text-xs text-slate-500">
                      {p.userName} · <span className="font-mono">{p.orderId}</span> · {f.date(p.createdAt)}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-awn-700">{f.taka(p.cashback)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <EmptyState title={o.nothing} />
            </div>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold">{t.admin.navWithdrawals}</h2>
            <Link href="/admin/withdrawals" className="text-sm font-semibold text-awn-700 hover:underline">
              {o.reviewAll}
            </Link>
          </div>
          {payouts.length ? (
            <ul className="divide-y divide-slate-100">
              {payouts.map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {w.userName} · {t.methods[w.method]}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      <span className="font-mono">{w.accountNumber}</span> · {f.date(w.createdAt)}
                    </p>
                  </div>
                  <p className="text-sm font-bold">{f.taka(w.amount)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <EmptyState title={o.nothing} />
            </div>
          )}
        </section>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={o.activeDeals} value={f.num(stats.activeDeals)} />
        <StatCard label={o.clicks} value={f.num(stats.clicksThisWeek)} />
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500">{o.adminLogin}</p>
          <p className="mt-2 font-semibold break-all text-slate-900">{OWNER_ADMIN_EMAIL}</p>
          <p className="mt-1 text-xs text-slate-500">{o.ownerNote}</p>
        </div>
      </div>
    </div>
  );
}
