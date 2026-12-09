import type { Metadata } from "next";
import { deleteStoreAction, saveStoreAction, toggleStoreAction } from "@/app/actions/admin";
import { StoreFormFields } from "@/components/admin-forms";
import { StoreLogo } from "@/components/cards";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/forms";
import { StatusBadge } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { listStores } from "@/lib/data";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.navStores };
}

export default async function AdminStoresPage() {
  await requireAdmin();
  const [{ t, f, locale }, storesList] = await Promise.all([getI18n(), listStores({ includeInactive: true })]);
  const s = t.admin.st;

  return (
    <div className="space-y-6">
      <details className="card group">
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">{s.add}</summary>
        <div className="border-t border-slate-100 px-5 py-5">
          <ActionForm action={saveStoreAction} resetOnSuccess className="space-y-4">
            <StoreFormFields t={t} idPrefix="new-store" />
            <SubmitButton pendingLabel={t.common.saving}>{s.save}</SubmitButton>
          </ActionForm>
        </div>
      </details>

      {storesList.map((store) => (
        <article key={store.id} className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <StoreLogo name={store.name} logoUrl={store.logoUrl} color={store.brandColor} alt={t.stores.logoAlt(store.name)} />
              <div>
                <p className="text-lg font-bold">{store.name}</p>
                <p className="text-sm text-slate-500">
                  /stores/{store.slug} · {store.websiteUrl}
                </p>
                <p className="mt-1 text-xs text-slate-500">{locale === "bn" ? store.descriptionBn || store.descriptionEn : store.descriptionEn}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={store.isActive ? "active" : "inactive"} label={store.isActive ? t.status.active : t.status.inactive} />
              <form action={toggleStoreAction}>
                <input type="hidden" name="id" value={store.id} />
                <SubmitButton className="btn btn-sm btn-outline">{store.isActive ? t.common.deactivate : t.common.activate}</SubmitButton>
              </form>
              <form action={deleteStoreAction}>
                <input type="hidden" name="id" value={store.id} />
                <ConfirmButton message={s.confirmDelete(store.name)}>{t.common.delete}</ConfirmButton>
              </form>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-500">{t.admin.navDeals}</dt>
              <dd className="font-semibold" data-link-count={store.linkCount}>
                {f.count(store.linkCount, s.links)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{s.affiliateParam}</dt>
              <dd className="font-mono">{store.affiliateParam ?? s.notSet}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{s.commission}</dt>
              <dd>{store.commissionPercent !== null ? f.pct(store.commissionPercent) : s.notSet}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{s.logoUrl}</dt>
              <dd className="font-mono text-xs break-all">{store.logoUrl ?? s.notSet}</dd>
            </div>
          </dl>
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-semibold text-awn-700">{t.common.edit}</summary>
            <ActionForm action={saveStoreAction} className="mt-4 space-y-4">
              <StoreFormFields store={store} t={t} idPrefix={`store-${store.id}`} />
              <SubmitButton pendingLabel={t.common.saving}>{s.save}</SubmitButton>
            </ActionForm>
          </details>
        </article>
      ))}
    </div>
  );
}
