import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ProductCard } from "@/components/cards";
import { EmptyState } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { DEAL_SORTS, isCategoryId, isDealSort, type DealSort } from "@/lib/config";
import { listCategoryCounts, listProducts, listStores } from "@/lib/data";
import { firstParam } from "@/lib/format";
import { getI18n } from "@/lib/i18n";

type RawParams = Record<string, string | string[] | undefined>;

function readFilters(sp: RawParams) {
  const category = firstParam(sp.category);
  const sort = firstParam(sp.sort);
  const max = firstParam(sp.max);
  return {
    q: firstParam(sp.q).trim().replace(/\s+/g, " ").slice(0, 60),
    storeSlug: firstParam(sp.store),
    category: isCategoryId(category) ? category : undefined,
    sort: (isDealSort(sort) ? sort : "recommended") as DealSort,
    maxPrice: /^\d{1,7}$/.test(max) && Number(max) > 0 ? Number(max) : undefined,
  };
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<RawParams> }): Promise<Metadata> {
  const [{ t }, sp] = await Promise.all([getI18n(), searchParams]);
  const { q, category } = readFilters(sp);
  return { title: q ? t.deals.resultsFor(q) : category ? t.cat[category] : t.deals.title };
}

function Chip({ href, active, count, children }: { href: string; active: boolean; count?: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
        active ? "bg-awn-700 text-white shadow-sm" : "bg-white text-slate-700 ring-1 ring-slate-200 hover:text-awn-700 hover:ring-awn-300"
      }`}
    >
      <span>{children}</span>
      {count !== undefined ? <span className={`text-xs ${active ? "text-awn-100" : "text-slate-400"}`}>{count}</span> : null}
    </Link>
  );
}

function RemovableChip({ href, label, removeLabel }: { href: string; label: string; removeLabel: string }) {
  return (
    <Link
      href={href}
      aria-label={removeLabel}
      className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-sm font-semibold text-gold-900 ring-1 ring-gold-300 transition hover:bg-gold-200"
    >
      {label} <span aria-hidden>✕</span>
    </Link>
  );
}

/** Deal listing: header search results, category tiles, store filters and sort — all real data. */
export default async function DealsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const filters = readFilters(await searchParams);
  const [{ t, f }, user, storesList] = await Promise.all([getI18n(), getCurrentUser(), listStores()]);
  const store = storesList.find((s) => s.slug === filters.storeSlug);
  const [deals, categories] = await Promise.all([
    listProducts({ storeId: store?.id, q: filters.q || undefined, category: filters.category, maxPrice: filters.maxPrice, sort: filters.sort }),
    listCategoryCounts({ storeId: store?.id }),
  ]);

  const state = {
    q: filters.q || undefined,
    store: store?.slug,
    category: filters.category,
    sort: filters.sort === "recommended" ? undefined : filters.sort,
    max: filters.maxPrice,
  };
  const href = (over: Partial<Record<keyof typeof state, string | number | undefined>>) => {
    const merged = { ...state, ...over };
    const params = new URLSearchParams();
    for (const key of ["q", "store", "category", "sort", "max"] as const) {
      const value = merged[key];
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    const qs = params.toString();
    return qs ? `/deals?${qs}` : "/deals";
  };

  const totalDeals = storesList.reduce((sum, s) => sum + s.dealCount, 0);
  const categoryTotal = categories.reduce((sum, c) => sum + c.count, 0);
  const title = filters.q ? t.deals.resultsFor(filters.q) : filters.category ? t.cat[filters.category] : store ? t.stores.dealsHeading(store.name) : t.deals.title;
  const hasFilters = Boolean(state.q || state.store || state.category || state.sort || state.max);

  const empty = filters.q ? (
    <EmptyState
      title={t.deals.noResults(filters.q)}
      description={t.deals.noResultsBody}
      action={
        <Link href="/deals" className="btn btn-primary">
          {t.deals.title}
        </Link>
      }
    />
  ) : store && store.dealCount === 0 ? (
    <EmptyState title={t.stores.noDeals} description={t.stores.emptyBody} />
  ) : (
    <EmptyState
      title={t.deals.empty}
      action={
        hasFilters ? (
          <Link href="/deals" className="btn btn-outline">
            {t.deals.clearFilters}
          </Link>
        ) : undefined
      }
    />
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link href="/" className="hover:text-awn-700">
          {t.common.home}
        </Link>{" "}
        <span aria-hidden>/</span>{" "}
        <Link href="/deals" className="hover:text-awn-700">
          {t.deals.title}
        </Link>
        {title !== t.deals.title ? (
          <>
            {" "}
            <span aria-hidden>/</span> <span className="text-slate-700">{title}</span>
          </>
        ) : null}
      </nav>

      <div className="mt-4 grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div>
            <p className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">{t.deals.filterStore}</p>
            <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
              <Chip href={href({ store: undefined, category: undefined })} active={!store} count={f.num(totalDeals)}>
                {t.stores.allStores}
              </Chip>
              {storesList.map((s) => (
                <Chip key={s.id} href={href({ store: s.slug, category: undefined })} active={store?.id === s.id} count={f.num(s.dealCount)}>
                  {s.name}
                </Chip>
              ))}
            </div>
          </div>
          {categories.length ? (
            <div>
              <p className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">{t.deals.filterCategory}</p>
              <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
                <Chip href={href({ category: undefined })} active={!filters.category} count={f.num(categoryTotal)}>
                  {t.deals.allCategories}
                </Chip>
                {categories.map((c) => (
                  <Chip key={c.id} href={href({ category: c.id })} active={filters.category === c.id} count={f.num(c.count)}>
                    {t.cat[c.id]}
                  </Chip>
                ))}
              </div>
            </div>
          ) : null}
        </aside>

        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.deals.subtitle} · {f.count(deals.length, t.deals.count)}
          </p>

          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            <span className="shrink-0 text-xs font-bold tracking-wider text-slate-500 uppercase">{t.deals.sortLabel}</span>
            {DEAL_SORTS.map((s) => (
              <Chip key={s} href={href({ sort: s === "recommended" ? undefined : s })} active={filters.sort === s}>
                {t.deals.sort[s]}
              </Chip>
            ))}
          </div>

          {filters.q || filters.maxPrice ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {filters.q ? <RemovableChip href={href({ q: undefined })} label={`“${filters.q}”`} removeLabel={t.deals.removeFilter(filters.q)} /> : null}
              {filters.maxPrice ? (
                <RemovableChip
                  href={href({ max: undefined })}
                  label={t.deals.under(f.taka(filters.maxPrice))}
                  removeLabel={t.deals.removeFilter(t.deals.under(f.taka(filters.maxPrice)))}
                />
              ) : null}
            </div>
          ) : null}

          <div className="mt-5">
            {deals.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                {deals.map((product) => (
                  <ProductCard key={product.id} product={product} t={t} f={f} loggedIn={Boolean(user)} returnTo={href({})} />
                ))}
              </div>
            ) : (
              empty
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
