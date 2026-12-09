import type { Metadata } from "next";
import { deleteDealAction, saveDealAction, toggleDealAction } from "@/app/actions/admin";
import { DealFormFields } from "@/components/admin-forms";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/forms";
import { StoreLogo } from "@/components/cards";
import { EmptyState, FilterTabs, StatusBadge } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { isCategoryId } from "@/lib/config";
import { listProducts, listStores, productClickCounts } from "@/lib/data";
import { firstParam } from "@/lib/format";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.navDeals };
}

export default async function AdminDealsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const slug = firstParam(sp.store);
  const [{ t, f }, storesList, deals, clickCounts] = await Promise.all([getI18n(), listStores({ includeInactive: true }), listProducts({ includeInactive: true }), productClickCounts()]);
  const visibleStores = slug ? storesList.filter((s) => s.slug === slug) : storesList;
  const storeOptions = storesList.map((s) => ({ id: s.id, name: s.name }));
  const d = t.admin.dl;

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600">{d.intro(f.taka(10))}</p>
      <details className="card group" open={deals.length === 0}>
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">{d.add}</summary>
        <div className="border-t border-slate-100 px-5 py-5">
          <ActionForm action={saveDealAction} resetOnSuccess className="space-y-4">
            <DealFormFields stores={storeOptions} t={t} idPrefix="new-deal" />
            <SubmitButton pendingLabel={t.common.saving}>{d.save}</SubmitButton>
          </ActionForm>
        </div>
      </details>

      <FilterTabs
        base="/admin/deals"
        param="store"
        current={slug}
        options={[{ value: "", label: t.common.all }, ...storesList.map((s) => ({ value: s.slug, label: `${s.name} (${f.num(s.linkCount)})` }))]}
      />

      {visibleStores.map((store) => {
        const items = deals.filter((deal) => deal.storeId === store.id);
        return (
          <section key={store.id} className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <StoreLogo name={store.name} logoUrl={store.logoUrl} color={store.brandColor} alt={t.stores.logoAlt(store.name)} size="sm" />
              {store.name}
              <span className="text-sm font-normal text-slate-500">{f.count(items.length, t.admin.st.links)}</span>
            </h2>
            {items.length ? (
              items.map((deal) => (
                <article key={deal.id} className="card p-4">
                  <div className="flex flex-wrap gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/img/${deal.id}`} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-lg bg-slate-100 object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">
                        {deal.title}
                        {isCategoryId(deal.category) ? <span className="ml-2 rounded-md bg-awn-50 px-1.5 py-0.5 align-middle text-[11px] font-semibold text-awn-700">{t.cat[deal.category]}</span> : null}
                      </p>
                      <p className="text-sm text-slate-600">
                        {f.taka(deal.price)} {deal.oldPrice ? <s className="text-slate-400">{f.taka(deal.oldPrice)}</s> : null} ·{" "}
                        <span className="font-semibold text-awn-700">{t.product.cashbackBadge(f.taka(deal.cashback))}</span> · {d.commission} {f.pct(deal.commissionPercent)}
                      </p>
                      <p className="truncate text-xs text-slate-500">{deal.affiliateUrl}</p>
                      <p className="text-xs text-slate-500">{f.count(clickCounts.get(deal.id) ?? 0, d.clicks)}</p>
                    </div>
                    <div className="flex flex-wrap items-start gap-2">
                      <StatusBadge status={deal.isActive ? "active" : "inactive"} label={deal.isActive ? t.status.active : t.status.inactive} />
                      <a href={deal.affiliateUrl} target="_blank" rel="noopener" className="btn btn-sm btn-ghost">
                        {d.testLink}
                      </a>
                      <form action={toggleDealAction}>
                        <input type="hidden" name="id" value={deal.id} />
                        <SubmitButton className="btn btn-sm btn-outline">{deal.isActive ? t.common.deactivate : t.common.activate}</SubmitButton>
                      </form>
                      <form action={deleteDealAction}>
                        <input type="hidden" name="id" value={deal.id} />
                        <ConfirmButton message={d.confirmDelete(deal.title)}>{t.common.delete}</ConfirmButton>
                      </form>
                    </div>
                  </div>
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-semibold text-awn-700">{t.common.edit}</summary>
                    <ActionForm action={saveDealAction} className="mt-4 space-y-4">
                      <DealFormFields deal={deal} stores={storeOptions} t={t} idPrefix={`deal-${deal.id}`} />
                      <SubmitButton pendingLabel={t.common.saving}>{d.save}</SubmitButton>
                    </ActionForm>
                  </details>
                </article>
              ))
            ) : (
              <EmptyState title={d.empty} />
            )}
          </section>
        );
      })}
    </div>
  );
}
