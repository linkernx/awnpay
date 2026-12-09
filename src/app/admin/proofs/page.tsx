import type { Metadata } from "next";
import { approveProofAction, rejectProofAction } from "@/app/actions/admin";
import { SubmitButton } from "@/components/forms";
import { EmptyState, FilterTabs, StatusBadge } from "@/components/ui";
import type { ProofStatus } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { listProofsAdmin } from "@/lib/data";
import { firstParam } from "@/lib/format";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.navProofs };
}

const TABS = ["pending", "approved", "rejected", "all"] as const;

export default async function AdminProofsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const raw = firstParam(sp.status);
  const current = (TABS as readonly string[]).includes(raw) ? raw : "pending";
  const [{ t, f }, proofs] = await Promise.all([getI18n(), listProofsAdmin({ status: current === "all" ? undefined : (current as ProofStatus) })]);
  const p = t.admin.pr;

  return (
    <div>
      <FilterTabs
        base="/admin/proofs"
        current={current}
        options={[
          { value: "pending", label: t.status.pending },
          { value: "approved", label: t.status.approved },
          { value: "rejected", label: t.status.rejected },
          { value: "all", label: t.common.all },
        ]}
      />
      {current === "pending" ? <p className="mb-4 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-sm text-gold-900">{p.rule}</p> : null}
      {proofs.length ? (
        <div className="space-y-4">
          {proofs.map((proof) => (
            <article key={proof.id} className="card p-5">
              <div className="flex flex-wrap gap-4">
                <a href={`/proofs/${proof.id}/screenshot`} target="_blank" rel="noopener" title={p.openScreenshot} className="shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/proofs/${proof.id}/screenshot`} alt={p.openScreenshot} className="h-28 w-28 rounded-xl border border-slate-200 bg-slate-50 object-cover" />
                </a>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{proof.productTitle}</p>
                      <p className="text-sm text-slate-500">
                        {proof.storeName} · {proof.userName} · {proof.userEmail}
                      </p>
                    </div>
                    <StatusBadge status={proof.status} label={t.status[proof.status]} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-xs text-slate-500">{p.orderId}</dt>
                      <dd className="font-mono font-semibold">{proof.orderId}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">{t.proofs.quantity}</dt>
                      <dd>{f.num(proof.quantity)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">{p.expected}</dt>
                      <dd className="font-semibold text-awn-700">{f.taka(proof.cashback)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">{p.submitted}</dt>
                      <dd>{f.dateTime(proof.createdAt)}</dd>
                    </div>
                  </dl>
                  <p className={`mt-2 text-xs font-medium ${proof.clickedBefore ? "text-awn-700" : "text-amber-700"}`}>{proof.clickedBefore ? `✓ ${p.clicked}` : `! ${p.noClick}`}</p>
                  {proof.note ? (
                    <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
                      {p.memberNote}: “{proof.note}”
                    </p>
                  ) : null}
                </div>
              </div>

              {proof.status === "pending" ? (
                <form action={approveProofAction} className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[170px_1fr_auto]">
                  <input type="hidden" name="id" value={proof.id} />
                  <div>
                    <label className="label text-xs" htmlFor={`amount-${proof.id}`}>
                      {p.credit}
                    </label>
                    <input id={`amount-${proof.id}`} name="amount" inputMode="numeric" defaultValue={proof.cashback} className="input" />
                  </div>
                  <div>
                    <label className="label text-xs" htmlFor={`note-${proof.id}`}>
                      {p.noteToMember} <span className="font-normal text-slate-400">({t.common.optional})</span>
                    </label>
                    <input id={`note-${proof.id}`} name="adminNote" className="input" placeholder={p.notePlaceholder} />
                  </div>
                  <div className="flex flex-wrap items-end gap-2">
                    <SubmitButton className="btn btn-primary">{p.approve}</SubmitButton>
                    <SubmitButton className="btn btn-outline hover:border-red-400 hover:text-red-700" formAction={rejectProofAction}>
                      {p.reject}
                    </SubmitButton>
                  </div>
                </form>
              ) : (
                <p className="mt-3 text-xs text-slate-500">
                  {p.reviewed(f.dateTime(proof.reviewedAt))}
                  {proof.adminNote ? ` — ${proof.adminNote}` : ""}
                </p>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title={p.empty} />
      )}
    </div>
  );
}
