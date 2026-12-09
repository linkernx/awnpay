import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard, StoreLogo } from "@/components/cards";
import { EmptyState } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { MEMBER_SHARE } from "@/lib/config";
import { getStoreBySlug, listProducts } from "@/lib/data";
import { getI18n } from "@/lib/i18n";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [{ t }, store] = await Promise.all([getI18n(), getStoreBySlug(slug)]);
  return { title: store ? t.stores.dealsHeading(store.name) : t.common.notFoundTitle };
}

export default async function StorePage({ params }: Props) {
  const { slug } = await params;
  const [{ t, f, locale }, store, user] = await Promise.all([getI18n(), getStoreBySlug(slug), getCurrentUser()]);
  if (!store || (!store.isActive && user?.role !== "admin")) notFound();
  const deals = await listProducts({ storeId: store.id });
  const description = locale === "bn" ? store.descriptionBn || store.descriptionEn : store.descriptionEn;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-6 text-sm text-slate-500">
        <Link href="/stores" className="hover:text-awn-700">
          {t.stores.allStores}
        </Link>{" "}
        / <span className="text-slate-700">{store.name}</span>
      </nav>
      <div className="card flex flex-wrap items-center gap-5 p-6 sm:p-8">
        <StoreLogo name={store.name} logoUrl={store.logoUrl} color={store.brandColor} alt={t.stores.logoAlt(store.name)} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold tracking-tight">{store.name}</h1>
          {description ? <p className="mt-1 text-slate-600">{description}</p> : null}
          {store.commissionPercent ? (
            <p className="mt-2 inline-flex rounded-full bg-gold-50 px-3 py-1 text-sm font-semibold text-gold-800 ring-1 ring-gold-200">
              {t.stores.rateNote(f.pct(store.commissionPercent * MEMBER_SHARE))}
            </p>
          ) : null}
        </div>
      </div>

      <h2 className="mt-10 mb-4 text-xl font-bold">{t.stores.dealsHeading(store.name)}</h2>
      {deals.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {deals.map((product) => (
            <ProductCard key={product.id} product={product} t={t} f={f} loggedIn={Boolean(user)} returnTo={`/stores/${store.slug}`} />
          ))}
        </div>
      ) : (
        <EmptyState title={t.stores.noDeals} description={t.stores.emptyBody} />
      )}
    </div>
  );
}
