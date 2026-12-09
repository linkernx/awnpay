import Link from "next/link";
import type { ReactNode } from "react";
import { StoreAvatar } from "@/components/ui";
import { MEMBER_SHARE } from "@/lib/config";
import type { ProductRow, StoreRow } from "@/lib/data";
import type { Dict } from "@/lib/dictionary";
import { discountPct, type Formatters } from "@/lib/format";

/** Deal card: real product photo, price, struck regular price, real discount % and cashback. */
export function ProductCard({
  product,
  t,
  f,
  loggedIn,
  returnTo,
  className = "",
}: {
  product: ProductRow;
  t: Dict;
  f: Formatters;
  loggedIn: boolean;
  returnTo: string;
  className?: string;
}) {
  const cashback = f.taka(product.cashback);
  const off = discountPct(product.price, product.oldPrice);
  const buttonClass = "btn btn-primary w-full px-2 py-2 text-center text-xs leading-tight whitespace-normal sm:text-sm";
  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:border-gold-300 hover:shadow-lg ${className}`}
      data-product-id={product.id}
    >
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/img/${product.id}`}
          alt={product.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        {off ? (
          <span className="absolute top-2 left-2 rounded-md bg-awn-700 px-1.5 py-0.5 text-[11px] font-bold text-white shadow-sm" data-discount={off}>
            {t.product.percentOff(f.pct(off))}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{product.storeName}</p>
        <h3 className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-sm leading-snug font-semibold text-slate-900">{product.title}</h3>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-extrabold text-slate-900" data-price={product.price}>
            {f.taka(product.price)}
          </span>
          {product.oldPrice ? (
            <s className="text-xs text-slate-400" data-old-price={product.oldPrice} title={t.product.oldPrice}>
              {f.taka(product.oldPrice)}
            </s>
          ) : null}
        </div>
        <p className="mt-1.5">
          <span
            className="inline-flex items-center rounded-md bg-gold-100 px-1.5 py-0.5 text-xs font-bold text-gold-900 ring-1 ring-gold-300 ring-inset"
            data-cashback={product.cashback}
          >
            {t.product.cashbackBadge(cashback)}
          </span>
        </p>
        <div className="mt-auto space-y-1.5 pt-3">
          {loggedIn ? (
            <a href={`/go/${product.id}`} target="_blank" rel="noopener" className={buttonClass}>
              {t.product.buyEarn(cashback)}
            </a>
          ) : (
            <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className={buttonClass}>
              {t.product.loginToEarn(cashback)}
            </Link>
          )}
          <Link href={`/dashboard/proofs?product=${product.id}`} className="block text-center text-xs font-semibold text-awn-700 hover:underline">
            {t.product.submitProof}
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Category tile: a real product photo from that category, its name and the real deal count. */
export function CategoryTile({ id, label, count, countLabel, imageId }: { id: string; label: string; count: number; countLabel: string; imageId: number | null }) {
  return (
    <Link
      href={`/deals?category=${id}`}
      data-category-tile={id}
      className="group flex flex-col rounded-2xl bg-white p-2.5 text-center ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-gold-300 sm:p-3"
    >
      <span className="relative block aspect-square overflow-hidden rounded-xl bg-linear-to-br from-awn-50 to-gold-100 ring-1 ring-black/5">
        {imageId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/img/${imageId}`} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        ) : null}
      </span>
      <span className="mt-2 line-clamp-2 text-xs font-bold text-slate-900 sm:text-sm">{label}</span>
      <span className="mt-0.5 text-[11px] font-semibold text-awn-700 sm:text-xs" data-category-count={count}>
        {countLabel}
      </span>
    </Link>
  );
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** A store's real logo on a white tile; falls back to an initials badge when no logo is set. */
export function StoreLogo({
  name,
  logoUrl,
  color,
  alt,
  size = "md",
}: {
  name: string;
  logoUrl: string | null;
  color?: string | null;
  alt: string;
  size?: "sm" | "md" | "lg";
}) {
  if (!logoUrl) return <StoreAvatar name={name} color={color} size={size} />;
  const sizes = { sm: "h-8 w-16 rounded-lg px-1.5", md: "h-12 w-24 rounded-xl px-2", lg: "h-16 w-36 rounded-2xl px-3" };
  return (
    <span className={`inline-flex shrink-0 items-center justify-center bg-white ring-1 ring-slate-200 ring-inset ${sizes[size]}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logoUrl} alt={alt} className="max-h-[66%] w-auto max-w-full object-contain" decoding="async" />
    </span>
  );
}

/**
 * Store box — homepage "Popular Stores" and the /stores page share this exact component:
 * logo, name, cashback line, real deal count and a Shop Now button, in AwnPay deep green + gold.
 * The cashback line shows a % only when the store has a real commission (member gets half);
 * otherwise it says cashback is per deal / deals are coming — never an invented number.
 */
export function StoreBox({ store, t, f }: { store: StoreRow; t: Dict; f: Formatters }) {
  const href = `/stores/${store.slug}`;
  const commission = store.commissionPercent;
  return (
    <article
      data-store-box={store.slug}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.05)] transition hover:-translate-y-0.5 hover:border-gold-300 hover:shadow-lg"
    >
      <div aria-hidden className="h-1 bg-linear-to-r from-awn-800 via-awn-600 to-gold-500" />
      <div className="bg-linear-to-br from-awn-50 via-white to-gold-50 px-4 pt-4 pb-3">
        <Link href={href} tabIndex={-1} aria-hidden className="flex h-16 items-center justify-center rounded-xl bg-white px-4 shadow-sm ring-1 ring-slate-200">
          {store.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={store.logoUrl} alt={t.stores.logoAlt(store.name)} className="max-h-10 w-auto max-w-full object-contain" decoding="async" data-store-logo />
          ) : (
            <StoreAvatar name={store.name} color={store.brandColor} />
          )}
        </Link>
      </div>
      <div className="flex flex-1 flex-col px-4 pt-3 pb-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-base font-bold text-slate-900">
            <Link href={href} className="hover:text-awn-700">
              {store.name}
            </Link>
          </h3>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600" data-deal-count={store.dealCount}>
            {f.count(store.dealCount, t.stores.dealsCount)}
          </span>
        </div>
        <p className="truncate text-xs text-slate-500">{hostOf(store.websiteUrl)}</p>
        <div className="mt-3 flex min-h-12 items-center rounded-xl bg-awn-50 px-3 py-2 ring-1 ring-awn-100 ring-inset">
          {commission !== null ? (
            <p className="flex items-center gap-2" title={t.stores.rateTitle(f.pct(commission))} data-cashback-line="rate">
              <span className="rounded-lg bg-gold-500 px-2 py-0.5 text-base leading-snug font-extrabold text-awn-950" data-cashback-rate={commission * MEMBER_SHARE}>
                {f.pct(commission * MEMBER_SHARE)}
              </span>
              <span className="text-sm font-semibold text-awn-800">{t.stores.cashbackWord}</span>
            </p>
          ) : (
            <p className="flex items-center gap-2 text-sm font-semibold text-awn-800" data-cashback-line="per-deal">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-gold-600" aria-hidden>
                <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
                <circle cx="7.5" cy="7.5" r="1.5" />
              </svg>
              {store.dealCount > 0 ? t.stores.perDeal : t.stores.comingSoon}
            </p>
          )}
        </div>
        <Link href={href} className="btn mt-4 w-full bg-awn-700 text-white shadow-sm hover:bg-awn-800 focus-visible:ring-awn-600" data-shop-now>
          {t.stores.shopNow}
          <span aria-hidden className="text-gold-300 transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      </div>
    </article>
  );
}

/** Shared responsive grid for store boxes (homepage + /stores). */
export function StoreGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 min-[440px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">{children}</div>;
}
