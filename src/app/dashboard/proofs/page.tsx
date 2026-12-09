import type { Metadata } from "next";
import { submitProofAction } from "@/app/actions/user";
import { ActionForm, SubmitButton } from "@/components/forms";
import { ScreenshotInput } from "@/components/screenshot-input";
import { EmptyState, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { MAX_SCREENSHOT_BYTES } from "@/lib/config";
import { listProducts, listStores, listUserProofs } from "@/lib/data";
import { firstParam } from "@/lib/format";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.proofs.title };
}

export default async function ProofsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser("/dashboard/proofs");
  const sp = await searchParams;
  const [{ t, f }, productsList, storesList, proofs] = await Promise.all([getI18n(), listProducts(), listStores(), listUserProofs(user.id)]);
  const groups = storesList.map((store) => ({ store, items: productsList.filter((p) => p.storeId === store.id) })).filter((g) => g.items.length > 0);
  const wanted = firstParam(sp.product);
  const preselected = productsList.some((p) => String(p.id) === wanted) ? wanted : "";

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <section className="card p-6 lg:self-start">
        <h2 className="text-lg font-bold">{t.proofs.title}</h2>
        <p className="mt-1 text-sm text-slate-500">{t.proofs.subtitle}</p>
        {groups.length ? (
          <ActionForm action={submitProofAction} resetOnSuccess className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="productId">
                {t.proofs.product}
              </label>
              <select id="productId" name="productId" required defaultValue={preselected} className="input">
                <option value="" disabled>
                  {t.proofs.choose}
                </option>
                {groups.map((g) => (
                  <optgroup key={g.store.id} label={g.store.name}>
                    {g.items.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} — {f.taka(p.price)} · {t.product.cashbackBadge(f.taka(p.cashback))}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-[96px_1fr] gap-3">
              <div>
                <label className="label" htmlFor="quantity">
                  {t.proofs.quantity}
                </label>
                <input id="quantity" name="quantity" type="number" min={1} max={10} defaultValue={1} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="orderId">
                  {t.proofs.orderId}
                </label>
                <input id="orderId" name="orderId" required maxLength={40} autoComplete="off" className="input font-mono" />
                <p className="hint">{t.proofs.orderIdHint}</p>
              </div>
            </div>
            <div>
              <span className="label">{t.proofs.screenshot}</span>
              <ScreenshotInput
                name="screenshot"
                maxBytes={MAX_SCREENSHOT_BYTES}
                labels={{
                  choose: t.proofs.chooseFile,
                  change: t.proofs.changeFile,
                  hint: t.proofs.screenshotHint,
                  tooBig: t.proofs.errors.screenshotSize,
                  badType: t.proofs.errors.screenshotType,
                }}
              />
            </div>
            <div>
              <label className="label" htmlFor="note">
                {t.proofs.note} <span className="font-normal text-slate-400">({t.common.optional})</span>
              </label>
              <textarea id="note" name="note" rows={2} maxLength={500} className="input" />
            </div>
            <SubmitButton className="btn btn-primary w-full" pendingLabel={t.proofs.submitting}>
              {t.proofs.submit}
            </SubmitButton>
          </ActionForm>
        ) : (
          <p className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">{t.proofs.noProducts}</p>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold">{t.proofs.mine}</h2>
        </div>
        {proofs.length ? (
          <ul className="divide-y divide-slate-100">
            {proofs.map((p) => (
              <li key={p.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">{p.productTitle}</p>
                  <p className="text-xs text-slate-500">
                    {p.storeName} · {t.proofs.orderId} <span className="font-mono">{p.orderId}</span> · {t.proofs.qty(f.num(p.quantity))} · {f.date(p.createdAt)}
                  </p>
                  {p.adminNote ? <p className={`mt-1 text-xs ${p.status === "rejected" ? "text-red-600" : "text-slate-500"}`}>{p.adminNote}</p> : null}
                  <a href={`/proofs/${p.id}/screenshot`} target="_blank" rel="noopener" className="mt-1 inline-block text-xs font-semibold text-awn-700 hover:underline">
                    {t.proofs.viewScreenshot}
                  </a>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-awn-700">{f.taka(p.cashback)}</p>
                  <StatusBadge status={p.status} label={t.status[p.status]} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-5">
            <EmptyState title={t.proofs.empty} />
          </div>
        )}
      </section>
    </div>
  );
}
