import type { Metadata } from "next";
import { markWithdrawalPaidAction, rejectWithdrawalAction } from "@/app/actions/admin";
import { CopyButton } from "@/components/copy-button";
import { SubmitButton } from "@/components/forms";
import { EmptyState, FilterTabs, StatusBadge } from "@/components/ui";
import type { WithdrawalStatus } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { listWithdrawalsAdmin } from "@/lib/data";
import { firstParam } from "@/lib/format";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.navWithdrawals };
}

const TABS = ["pending", "paid", "rejected", "all"] as const;

export default async function AdminWithdrawalsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const raw = firstParam(sp.status);
  const current = (TABS as readonly string[]).includes(raw) ? raw : "pending";
  const [{ t, f }, rows] = await Promise.all([getI18n(), listWithdrawalsAdmin({ status: current === "all" ? undefined : (current as WithdrawalStatus) })]);
  const w = t.admin.wd;

  return (
    <div>
      <FilterTabs
        base="/admin/withdrawals"
        current={current}
        options={[
          { value: "pending", label: t.status.pending },
          { value: "paid", label: t.status.paid },
          { value: "rejected", label: t.status.rejected },
          { value: "all", label: t.common.all },
        ]}
      />
      {rows.length ? (
        <div className="space-y-4">
          {rows.map((row) => (
            <article key={row.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-2xl font-extrabold text-slate-900">{f.taka(row.amount)}</p>
                  <p className="text-sm text-slate-500">
                    {row.userName} · {row.userEmail}
                    {row.userPhone ? ` · ${row.userPhone}` : ""}
                  </p>
                </div>
                <StatusBadge status={row.status} label={t.status[row.status]} />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-slate-500">{w.method}</dt>
                  <dd className="font-semibold">{t.methods[row.method]}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{w.account}</dt>
                  <dd className="flex flex-wrap items-center gap-2">
                    <span className="font-mono">{row.accountNumber}</span>
                    <CopyButton value={row.accountNumber} label={t.common.copy} copiedLabel={t.common.copied} className="btn btn-sm btn-outline px-2 py-0.5" />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{w.requested}</dt>
                  <dd>{f.dateTime(row.createdAt)}</dd>
                </div>
              </dl>

              {row.status === "pending" ? (
                <>
                  <p className={`mt-3 text-xs ${row.balanceAfter < 0 ? "font-semibold text-red-700" : "text-slate-500"}`}>
                    {row.balanceAfter < 0 ? w.negative : w.balanceAfter(f.taka(row.balanceAfter))}
                  </p>
                  <form action={markWithdrawalPaidAction} className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[1fr_1fr_auto]">
                    <input type="hidden" name="id" value={row.id} />
                    <div>
                      <label className="label text-xs" htmlFor={`ref-${row.id}`}>
                        {w.reference}
                      </label>
                      <input id={`ref-${row.id}`} name="reference" className="input font-mono" />
                    </div>
                    <div>
                      <label className="label text-xs" htmlFor={`wnote-${row.id}`}>
                        {w.noteToMember} <span className="font-normal text-slate-400">({t.common.optional})</span>
                      </label>
                      <input id={`wnote-${row.id}`} name="adminNote" className="input" />
                    </div>
                    <div className="flex flex-wrap items-end gap-2">
                      <SubmitButton className="btn btn-primary">{w.markPaid}</SubmitButton>
                      <SubmitButton className="btn btn-outline hover:border-red-400 hover:text-red-700" formAction={rejectWithdrawalAction}>
                        {w.reject}
                      </SubmitButton>
                    </div>
                  </form>
                </>
              ) : (
                <p className="mt-3 text-xs text-slate-500">
                  {w.processed(f.dateTime(row.processedAt))}
                  {row.reference ? ` · TrxID ${row.reference}` : ""}
                  {row.adminNote ? ` — ${row.adminNote}` : ""}
                </p>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={w.empty} />
      )}
    </div>
  );
}
