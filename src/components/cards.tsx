import Link from "next/link";
import type { ReactNode } from "react";
import { StoreAvatar } from "@/components/ui";
import { MEMBER_SHARE } from "@/lib/config";
import type { ProductRow, StoreRow } from "@/lib/data";
import type { Dict } from "@/lib/dictionary";
import { discountPct, type Formatters } from "@/lib/format";

/**
 * Deal card, Munafaz-style: square product photo with a red/pink % OFF pill top-left,
 * a store pill (name + green live dot) overlapping the photo's bottom edge, bold title,
 * bold price with struck old price, a pale peach cashback pill, and an orange CTA.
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
      className={`group flex flex-col rounded-[20px] bg-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift ${className}`}
      data-product-id={product.id}
    >
      <div className="relative">
        <div className="relative aspect-square overflow-hidden rounded-t-[20px] bg-peach">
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
          <span className="absolute top-3 left-3 rounded-full bg-rose-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-md" data-discount={off}>
            {t.product.percentOff(f.pct(off))}
          </span>
        ) : null}
        <span className="absolute -bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white py-1 pr-3 pl-2 text-xs font-bold text-slate-800 shadow-md ring-1 ring-slate-100">
          <span className="h-2 w-2 rounded-full bg-green-500" aria-hidden />
          {product.storeName}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4 pt-6">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm leading-snug font-bold text-slate-900">{product.title}</h3>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-xl font-extrabold text-slate-900" data-price={product.price}>
            {f.taka(product.price)}
          </span>
          {product.oldPrice ? (
            <s className="text-xs text-slate-400" data-old-price={product.oldPrice} title={t.product.oldPrice}>
              {f.taka(product.oldPrice)}
            </s>
          ) : null}
        </div>
        <p className="mt-2">
          <span className="inline-flex items-center rounded-full bg-peach px-2.5 py-1 text-xs font-bold text-brand-700" data-cashback={product.cashback}>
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
 * Category tile: full-bleed real product photo, dark gradient at the bottom,
 * white bold label bottom-left with a small count pill. Fixed width for the
 * horizontally scrolling category row.
 */
export function CategoryTile({ id, label, count, countLabel, imageId }: { id: string; label: string; count: number; countLabel: string; imageId: number | null }) {
  return (
    <Link
      href={`/deals?category=${id}`}
      data-category-tile={id}
      className="group relative block w-44 shrink-0 overflow-hidden rounded-[20px] shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift sm:w-52"
    >
      <span className="relative block aspect-[3/4] bg-peach">
        {imageId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/img/${imageId}`} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        ) : null}
        <span aria-hidden className="absolute inset-0 bg-linear-to-t from-black/75 via-black/15 to-transparent" />
      </span>
      <span className="absolute right-3 bottom-3 left-3 text-left">
        <span className="block text-sm leading-snug font-extrabold text-white drop-shadow sm:text-base">{label}</span>
        <span className="mt-1.5 inline-flex rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-bold text-brand-800" data-category-count={count}>
          {countLabel}
        </span>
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
 * Store box — homepage "Popular Stores" and the /stores page share this exact component:
 * centred white card, store logo centred on top, bold name, one short cashback line and a
 * full-width orange Shop Now pill. The cashback line shows a % only when the store has a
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
      className="group relative flex flex-col items-center rounded-[20px] bg-white p-5 text-center shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
    >
      {store.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={store.logoUrl} alt={t.stores.logoAlt(store.name)} className="h-12 w-auto max-w-36 object-contain" decoding="async" data-store-logo />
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
