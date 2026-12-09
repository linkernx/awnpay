import type { Metadata } from "next";
import { adjustWalletAction } from "@/app/actions/admin";
import { ActionForm, SubmitButton } from "@/components/forms";
import { EmptyState } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { listLedger, listWalletsAdmin } from "@/lib/data";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.navWallets };
}

export default async function AdminWalletsPage() {
  await requireAdmin();
  const [{ t, f }, wallets, ledger] = await Promise.all([getI18n(), listWalletsAdmin(), listLedger(50)]);
  const w = t.admin.wl;

  return (
    <div className="space-y-8">
      <p className="text-sm text-slate-600">{w.intro}</p>
      {wallets.length ? (
        <div className="space-y-3">
          {wallets.map((m) => (
            <article key={m.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{m.name}</p>
                  <p className="text-sm break-all text-slate-500">{m.email}</p>
                </div>
                <p className="text-right">
                  <span className="block text-xs text-slate-500">{t.dash.available}</span>
                  <span className="text-xl font-extrabold text-awn-700">{f.taka(m.credits - m.reserved)}</span>
                </p>
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">{t.dash.pending}</dt>
                  <dd className="font-semibold">{f.taka(m.pending)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{t.dash.earned}</dt>
                  <dd className="font-semibold">{f.taka(m.earned)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{t.dash.withdrawn}</dt>
                  <dd className="font-semibold">{f.taka(m.withdrawn)}</dd>
                </div>
              </dl>
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-semibold text-awn-700">{w.adjust}</summary>
                <ActionForm action={adjustWalletAction} resetOnSuccess className="mt-3 grid gap-3 sm:grid-cols-[180px_1fr_auto]">
                  <input type="hidden" name="userId" value={m.id} />
                  <div>
                    <label className="label text-xs" htmlFor={`adj-${m.id}`}>
                      {w.amount}
                    </label>
                    <input id={`adj-${m.id}`} name="amount" inputMode="numeric" required className="input" />
                  </div>
                  <div>
                    <label className="label text-xs" htmlFor={`adjnote-${m.id}`}>
                      {w.reason}
                    </label>
                    <input id={`adjnote-${m.id}`} name="note" required className="input" />
                  </div>
                  <div className="flex items-end">
                    <SubmitButton pendingLabel={t.common.saving}>{w.apply}</SubmitButton>
                  </div>
                </ActionForm>
              </details>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={w.noMembers} />
      )}

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold">{w.ledger}</h2>
        </div>
        {ledger.length ? (
          <ul className="divide-y divide-slate-100">
            {ledger.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{e.type === "cashback" ? t.dash.entryCashback(e.productTitle ?? "") : t.dash.entryAdjustment}</p>
                  <p className="truncate text-xs text-slate-500">
                    {e.userName} · {e.userEmail} · {f.dateTime(e.createdAt)}
                    {e.note ? ` · ${e.note}` : ""}
                  </p>
                </div>
                <p className={`text-sm font-bold ${e.amount < 0 ? "text-red-600" : "text-awn-700"}`}>
                  {e.amount > 0 ? "+" : ""}
                  {f.taka(e.amount)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5">
            <EmptyState title={w.noEntries} />
          </div>
        )}
      </section>
    </div>
  );
}
