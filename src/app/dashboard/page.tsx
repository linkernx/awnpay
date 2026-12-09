import type { Metadata } from "next";
import Link from "next/link";
import { Alert, EmptyState, StatCard, StatusBadge, StoreAvatar } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { MIN_WITHDRAWAL, type PayoutMethodId } from "@/lib/config";
import { getWallet, listUserClicks, listWalletActivity } from "@/lib/data";
import type { Dict } from "@/lib/dictionary";
import { firstParam } from "@/lib/format";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.nav.dashboard };
}

export default async function WalletPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser("/dashboard");
  const sp = await searchParams;
  const [{ t, f }, wallet, activity, visits] = await Promise.all([getI18n(), getWallet(user.id), listWalletActivity(user.id, 20), listUserClicks(user.id, 6)]);
  const canWithdraw = wallet.available >= MIN_WITHDRAWAL;
  const statusLabel = (s: string) => t.status[s as keyof Dict["status"]] ?? s;

  return (
    <div className="space-y-8">
      {firstParam(sp.welcome) === "1" ? <Alert kind="ok">{t.dash.welcome}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard tone="green" label={t.dash.available} value={f.taka(wallet.available)} hint={canWithdraw ? t.dash.ready : t.dash.minNote(f.taka(MIN_WITHDRAWAL))}>
          <Link href="/dashboard/withdraw" className="btn btn-gold btn-sm mt-4">
            {t.dash.withdrawBtn}
          </Link>
        </StatCard>
        <StatCard label={t.dash.pending} value={f.taka(wallet.pending)} hint={t.dash.pendingHint} />
        <StatCard label={t.dash.earned} value={f.taka(wallet.earned)} hint={t.dash.earnedHint} />
        <StatCard label={t.dash.withdrawn} value={f.taka(wallet.withdrawn)} hint={wallet.inProcess ? t.dash.inProcess(f.taka(wallet.inProcess)) : t.dash.sentToWallet} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold">{t.dash.activity}</h2>
            <Link href="/dashboard/proofs" className="text-sm font-semibold text-awn-700 hover:underline">
              {t.dash.submitProofCta}
            </Link>
          </div>
          {activity.length ? (
            <ul className="divide-y divide-slate-100">
              {activity.map((item) => (
                <li key={item.key} className="flex items-center gap-4 px-5 py-3.5">
                  <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${item.amount < 0 ? "bg-slate-100 text-slate-700" : "bg-gold-100 text-gold-800"}`}>৳</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.kind === "cashback"
                        ? t.dash.entryCashback(item.title ?? "")
                        : item.kind === "adjustment"
                          ? t.dash.entryAdjustment
                          : t.dash.entryWithdrawal(item.method ? t.methods[item.method as PayoutMethodId] : "")}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {item.note ? `${item.note} · ` : ""}
                      {f.dateTime(item.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${item.amount < 0 ? "text-slate-700" : "text-awn-700"}`}>
                      {item.amount > 0 ? "+" : ""}
                      {f.taka(item.amount)}
                    </p>
                    <StatusBadge status={item.status} label={statusLabel(item.status)} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <EmptyState
                title={t.dash.noActivity}
                description={t.dash.noActivityBody}
                action={
                  <Link href="/deals" className="btn btn-primary">
                    {t.dash.findDeal}
                  </Link>
                }
              />
            </div>
          )}
        </section>

        <aside className="card p-5 lg:self-start">
          <h2 className="font-bold">{t.dash.recentClicks}</h2>
          {visits.length ? (
            <ul className="mt-3 space-y-3">
              {visits.map((v) => (
                <li key={v.id} className="flex items-center gap-3">
                  <StoreAvatar name={v.storeName} color={v.storeColor} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{v.productTitle ?? v.storeName}</p>
                    <p className="text-xs text-slate-500">
                      {v.storeName} · {f.dateTime(v.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">{t.dash.noClicks}</p>
          )}
        </aside>
      </div>
    </div>
  );
}
