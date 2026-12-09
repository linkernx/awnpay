import Link from "next/link";
import type { ReactNode } from "react";
import { StoreAvatar } from "@/components/ui";
import { MEMBER_SHARE } from "@/lib/config";
import type { ProductRow, StoreRow } from "@/lib/data";
import type { Dict } from "@/lib/dictionary";
import { discountPct, type Formatters } from "@/lib/format";

/**
 * Deal card, Rokomari-style: white card with a thin grey border, square product photo,
 * small grey store name, bold title (2 lines), bold black sale price with a grey
 * struck old price, a red circular % OFF badge overlapping the image's top-left corner,
 * a soft cashback pill, and a blue CTA. No invented stars, reviews or stock lines.
 */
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
      className={`group flex flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05),0_10px_24px_rgba(16,24,40,0.06)] transition hover:-translate-y-1 hover:shadow-lift ${className}`}
      data-product-id={product.id}
    >
      <div className="relative">
        <div className="relative aspect-square overflow-hidden bg-slate-50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/img/${product.id}`}
            alt={product.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        </div>
        {off ? (
          <span
            className="absolute top-2.5 left-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-center text-[11px] leading-tight font-extrabold text-white shadow-md ring-2 ring-white"
            data-discount={off}
          >
            -{f.pct(off)}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm leading-snug font-bold text-slate-900">{product.title}</h3>
        <p className="mt-1 truncate text-xs text-slate-500">{product.storeName}</p>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-[1.4rem]" data-price={product.price}>
            {f.taka(product.price)}
          </span>
          {product.oldPrice ? (
            <s className="text-xs text-slate-400" data-old-price={product.oldPrice} title={t.product.oldPrice}>
              {f.taka(product.oldPrice)}
            </s>
          ) : null}
        </div>
        <p className="mt-2">
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200" data-cashback={product.cashback}>
            {t.product.cashbackBadge(cashback)}
          </span>
        </p>
        <div className="mt-auto space-y-1.5 pt-4">
          {loggedIn ? (
            <a href={`/go/${product.id}`} target="_blank" rel="noopener" className={buttonClass}>
              {t.product.buyEarn(cashback)}
            </a>
          ) : (
            <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className={buttonClass}>
              {t.product.loginToEarn(cashback)}
            </Link>
          )}
          <Link href={`/dashboard/proofs?product=${product.id}`} className="block text-center text-xs font-semibold text-brand-700 hover:underline">
            {t.product.submitProof}
          </Link>
        </div>
      </div>
    </article>
  );
}

/**
 * Category tile, Rokomari-style: a white rounded-square image box with the real
 * category photo, and the category label in small black text centred BELOW the box.
 * Fixed narrow width for the horizontally scrolling category row.
 */
export function CategoryTile({ id, label, count, countLabel, imageId }: { id: string; label: string; count: number; countLabel: string; imageId: number | null }) {
  return (
    <Link href={`/deals?category=${id}`} data-category-tile={id} className="group block w-28 shrink-0 sm:w-32">
      <span className="block overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-soft transition group-hover:-translate-y-0.5 group-hover:shadow-lift">
        <span className="relative block aspect-square overflow-hidden rounded-lg bg-slate-50">
          {imageId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/img/${imageId}`} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
          ) : null}
        </span>
      </span>
      <span className="mt-2 block text-center text-sm leading-snug font-semibold text-slate-900">{label}</span>
      <span className="mt-0.5 block text-center text-xs text-slate-500" data-category-count={count}>
        {countLabel}
      </span>
    </Link>
  );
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
 * Store box — homepage "Top Cashback Stores" and the /stores page share this exact component:
 * centred white card, store logo centred on top, bold name, one short cashback line and a
 * full-width blue Shop Now pill. The cashback line shows a % only when the store has a
 * real commission (member gets half); a store with no deals shows "No deals yet" and no
 * Shop Now button — never an invented number.
 */
export function StoreBox({ store, t, f }: { store: StoreRow; t: Dict; f: Formatters }) {
  const href = `/stores/${store.slug}`;
  const commission = store.commissionPercent;
  const hasDeals = store.dealCount > 0;
  return (
    <article
      data-store-box={store.slug}
      className="group relative flex flex-col items-center rounded-2xl border border-slate-200/70 bg-linear-to-b from-white to-brand-50/70 p-5 text-center shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
    >
      {store.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={store.logoUrl} alt={t.stores.logoAlt(store.name)} className="h-14 w-auto max-w-36 object-contain" decoding="async" data-store-logo />
      ) : (
        <StoreAvatar name={store.name} color={store.brandColor} size="md" />
      )}
      <h3 className="mt-3 text-base leading-snug font-bold text-slate-900">
        <Link href={href} className="hover:text-brand-700">
          {store.name}
        </Link>
      </h3>
      {hasDeals && commission !== null ? (
        <p className="mt-1.5 text-sm leading-snug font-semibold text-slate-700" data-cashback-line="rate">
          {t.stores.shopLine(store.name, f.pct(commission * MEMBER_SHARE))}
        </p>
      ) : hasDeals ? (
        <p className="mt-1.5 text-sm leading-snug font-semibold text-slate-700" data-cashback-line="per-deal">
          {t.stores.perDeal}
        </p>
      ) : (
        <p className="mt-1.5 text-sm leading-snug font-semibold text-slate-500" data-cashback-line="none">
          {t.stores.noDeals}
        </p>
      )}
      {hasDeals ? (
        <div className="mt-auto w-full pt-4">
          <Link href={href} className="btn btn-primary w-full" data-shop-now>
            {t.stores.shopNow}
          </Link>
        </div>
      ) : null}
    </article>
  );
}

/** Shared responsive grid for store boxes (homepage + /stores). */
export function StoreGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 min-[440px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">{children}</div>;
}
