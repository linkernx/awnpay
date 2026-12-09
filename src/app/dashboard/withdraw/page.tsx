import type { Metadata } from "next";
import { requestWithdrawalAction } from "@/app/actions/user";
import { ActionForm, SubmitButton } from "@/components/forms";
import { EmptyState, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { MIN_WITHDRAWAL, PAYOUT_METHODS } from "@/lib/config";
import { getWallet, listUserWithdrawals } from "@/lib/data";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.withdraw.title };
}

export default async function WithdrawPage() {
  const user = await requireUser("/dashboard/withdraw");
  const [{ t, f }, wallet, history] = await Promise.all([getI18n(), getWallet(user.id), listUserWithdrawals(user.id)]);
  const eligible = wallet.available >= MIN_WITHDRAWAL;

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <section className="card p-6 lg:self-start">
        <h2 className="mb-4 text-lg font-bold">{t.withdraw.title}</h2>
        <div className="rounded-2xl bg-linear-to-br from-awn-700 to-awn-900 p-5 text-white">
          <p className="text-sm text-awn-100">{t.withdraw.available}</p>
          <p className="mt-1 text-3xl font-extrabold">{f.taka(wallet.available)}</p>
          <p className="mt-1 text-xs text-awn-100/80" data-min-withdrawal={MIN_WITHDRAWAL}>
            {t.withdraw.minNote(f.taka(MIN_WITHDRAWAL))}
          </p>
        </div>
        {!eligible ? <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">{t.withdraw.notEnough(f.taka(MIN_WITHDRAWAL))}</p> : null}

        <ActionForm action={requestWithdrawalAction} resetOnSuccess className="mt-5 space-y-4">
          <fieldset>
            <legend className="label">{t.withdraw.method}</legend>
            <div className="grid grid-cols-3 gap-2">
              {PAYOUT_METHODS.map((m, i) => (
                <label
                  key={m.id}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 px-2 py-2.5 text-sm font-semibold transition has-[:checked]:border-awn-600 has-[:checked]:bg-awn-50 has-[:checked]:text-awn-800"
                >
                  <input type="radio" name="method" value={m.id} defaultChecked={i === 0} className="accent-awn-700" />
                  {t.methods[m.id]}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="label" htmlFor="amount">
              {t.withdraw.amount}
            </label>
            <input id="amount" name="amount" inputMode="numeric" required className="input" placeholder={String(MIN_WITHDRAWAL)} />
          </div>
          <div>
            <label className="label" htmlFor="accountNumber">
              {t.withdraw.number}
            </label>
            <input id="accountNumber" name="accountNumber" inputMode="tel" required className="input" placeholder="01XXXXXXXXX" />
            <p className="hint">{t.withdraw.numberHint}</p>
          </div>
          <SubmitButton className="btn btn-primary w-full" pendingLabel={t.withdraw.submitting}>
            {t.withdraw.submit}
          </SubmitButton>
        </ActionForm>
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold">{t.withdraw.history}</h2>
        </div>
        {history.length ? (
          <ul className="divide-y divide-slate-100">
            {history.map((w) => (
              <li key={w.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div>
                  <p className="text-sm font-bold">{f.taka(w.amount)}</p>
                  <p className="text-xs text-slate-500">
                    {t.methods[w.method]} · <span className="font-mono">{w.accountNumber}</span> · {f.date(w.createdAt)}
                  </p>
                  {w.reference ? <p className="mt-1 text-xs text-slate-500">{t.withdraw.ref(w.reference)}</p> : null}
                  {w.adminNote ? <p className={`mt-1 text-xs ${w.status === "rejected" ? "text-red-600" : "text-slate-500"}`}>{w.adminNote}</p> : null}
                </div>
                <div className="text-right">
                  <StatusBadge status={w.status} label={t.status[w.status]} />
                  {w.processedAt ? <p className="mt-1 text-xs text-slate-500">{t.withdraw.processed(f.date(w.processedAt))}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5">
            <EmptyState title={t.withdraw.empty} />
          </div>
        )}
      </section>
    </div>
  );
}
