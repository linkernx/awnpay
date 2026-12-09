import Link from "next/link";
import type { ReactNode } from "react";
import { CategoryTile, ProductCard, StoreBox } from "@/components/cards";
import { DealRow, ROW_CARD, SectionHeading } from "@/components/deal-row";
import { HeroCarousel } from "@/components/hero-carousel";
import { ScrollRow } from "@/components/scroll-row";
import { Tabs } from "@/components/tabs";
import { EmptyState } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { BUDGET_PRICE, MEMBER_SHARE, MIN_WITHDRAWAL } from "@/lib/config";
import { getWallet, listCategoryCounts, listProducts, listStores, type ProductRow } from "@/lib/data";
import { discountPct } from "@/lib/format";
import { getI18n } from "@/lib/i18n";

const SLIDE = "relative flex h-full min-h-[340px] items-center overflow-hidden px-6 py-10 sm:px-10 lg:min-h-[380px]";

function Photo({ product, className, eager = false }: { product: ProductRow; className: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/img/${product.id}`} alt={product.title} loading={eager ? "eager" : "lazy"} decoding="async" className={className} />
  );
}

function TrustIcon({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-awn-50 text-awn-700 ring-1 ring-awn-100">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </span>
  );
}

/**
 * Homepage — Rokomari-style structure (search header, hero slider, category tiles, deal rows)
 * in AwnPay's deep green + gold. Every number, photo and product comes from the real catalogue.
 */
export default async function HomePage() {
  const [{ t, f }, user, storesList, categories, savings, budget, catalogue] = await Promise.all([
    getI18n(),
    getCurrentUser(),
    listStores(),
    listCategoryCounts(),
    listProducts({ sort: "discount", discountedOnly: true, limit: 10 }),
    listProducts({ maxPrice: BUDGET_PRICE, sort: "price-asc", limit: 12 }),
    listProducts(),
  ]);
  const wallet = user ? await getWallet(user.id) : null;
  const min = f.taka(MIN_WITHDRAWAL);
  const byId = new Map(catalogue.map((p) => [p.id, p]));
  const rowLabels = { prev: t.home.scrollPrev, next: t.home.scrollNext };
  const card = (p: ProductRow) => <ProductCard key={p.id} product={p} t={t} f={f} loggedIn={Boolean(user)} returnTo="/deals" className={ROW_CARD} />;

  /* ---------------- hero slides ---------------- */
  const showcase = categories
    .map((c) => byId.get(c.sampleId))
    .filter((p): p is ProductRow => Boolean(p))
    .slice(0, 4);

  const slides: ReactNode[] = [
    <div key="brand" className={`${SLIDE} bg-linear-to-br from-awn-800 via-awn-700 to-awn-900 text-white`}>
      <div aria-hidden className="pointer-events-none absolute -top-28 -right-24 h-96 w-96 rounded-full bg-gold-500/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-awn-400/20 blur-3xl" />
      <div className="relative grid w-full items-center gap-8 md:grid-cols-[1.15fr_1fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-gold-200 ring-1 ring-white/20">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-400" /> {t.home.badge}
          </span>
          <h1 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            {t.home.title1}
            <br />
            <span className="text-gold-400">{t.home.title2}</span>
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-awn-50/90 sm:text-base">{t.home.heroSubtitle}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/deals" className="btn btn-gold px-5 py-3">
              {t.home.ctaDeals}
            </Link>
            <Link href={user ? "/dashboard" : "/register"} className="btn border border-white/30 px-5 py-3 text-white hover:bg-white/10">
              {user ? t.home.ctaWallet : t.home.ctaJoin}
            </Link>
          </div>
        </div>
        {showcase.length ? (
          <div className="hidden w-full max-w-sm grid-cols-2 gap-3 justify-self-end md:grid">
            {showcase.map((p, i) => (
              <div key={p.id} className={`relative overflow-hidden rounded-2xl bg-white p-1.5 shadow-xl shadow-awn-950/30 ${i % 2 ? "translate-y-4" : ""}`}>
                <Photo product={p} eager className="aspect-square w-full rounded-xl object-cover" />
                <span className="absolute right-3 bottom-3 rounded-lg bg-awn-900/90 px-2 py-0.5 text-xs font-bold text-white">{f.taka(p.price)}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>,
  ];

  for (const store of storesList) {
    if (store.commissionPercent === null || store.dealCount === 0) continue;
    const commission = store.commissionPercent;
    const photos = catalogue.filter((p) => p.storeId === store.id).slice(0, 3);
    slides.push(
      <div key={`store-${store.id}`} className={`${SLIDE} bg-linear-to-br from-gold-300 via-gold-400 to-gold-500 text-awn-950`}>
        <div aria-hidden className="pointer-events-none absolute -right-16 -bottom-24 h-80 w-80 rounded-full bg-white/30 blur-3xl" />
        <div className="relative grid w-full items-center gap-8 md:grid-cols-[1.1fr_1fr]">
          <div>
            {store.logoUrl ? (
              <span className="inline-flex h-12 items-center rounded-xl bg-white px-4 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={store.logoUrl} alt={t.stores.logoAlt(store.name)} className="h-7 w-auto" />
              </span>
            ) : null}
            <h2 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">{t.home.storeSlideTitle(f.pct(commission * MEMBER_SHARE), store.name)}</h2>
            <p className="mt-3 text-sm font-medium text-awn-900/80 sm:text-base">{t.home.storeSlideBody(f.count(store.dealCount, t.stores.dealsCount), f.pct(commission))}</p>
            <Link href={`/stores/${store.slug}`} className="btn mt-6 bg-awn-800 px-5 py-3 text-white hover:bg-awn-900">
              {t.home.shopStore(store.name)}
            </Link>
          </div>
          {photos.length ? (
            <div className="hidden grid-cols-3 gap-3 md:grid">
              {photos.map((p) => (
                <div key={p.id} className="overflow-hidden rounded-2xl bg-white p-1.5 shadow-lg shadow-gold-800/20">
                  <Photo product={p} className="aspect-[3/4] w-full rounded-xl object-cover" />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>,
    );
  }

  const top = savings[0];
  const topOff = top ? discountPct(top.price, top.oldPrice) : null;
  if (top) {
    slides.push(
      <div key="saving" className={`${SLIDE} bg-linear-to-br from-awn-950 via-awn-900 to-awn-700 text-white`}>
        <div aria-hidden className="pointer-events-none absolute -top-20 left-1/3 h-72 w-72 rounded-full bg-gold-500/15 blur-3xl" />
        <div className="relative grid w-full items-center gap-8 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-gold-300 uppercase">{t.home.savingEyebrow}</p>
            <h2 className="mt-3 text-2xl leading-tight font-extrabold sm:text-3xl lg:text-4xl">{top.title}</h2>
            <p className="mt-1 text-sm text-awn-100">{top.storeName}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="text-4xl font-extrabold">{f.taka(top.price)}</span>
              {top.oldPrice ? <s className="text-lg text-awn-200/80">{f.taka(top.oldPrice)}</s> : null}
              {topOff ? <span className="rounded-lg bg-gold-500 px-2.5 py-1 text-sm font-extrabold text-awn-950">{t.product.percentOff(f.pct(topOff))}</span> : null}
            </div>
            <p className="mt-3 inline-flex rounded-lg bg-white/10 px-3 py-1.5 text-sm font-semibold text-gold-200 ring-1 ring-white/15">{t.home.plusCashback(f.taka(top.cashback))}</p>
            <div className="mt-6">
              <Link href="/deals?sort=discount" className="btn btn-gold px-5 py-3">
                {t.home.seeSavings}
              </Link>
            </div>
          </div>
          <div className="mx-auto hidden w-full max-w-[300px] md:block">
            <div className="overflow-hidden rounded-3xl bg-white p-2 shadow-2xl shadow-black/30">
              <Photo product={top} className="aspect-square w-full rounded-2xl object-cover" />
            </div>
          </div>
        </div>
      </div>,
    );
  }

  slides.push(
    <div key="withdraw" className={`${SLIDE} bg-linear-to-br from-awn-50 via-white to-gold-50 text-awn-950`}>
      <div className="relative grid w-full items-center gap-8 md:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="text-3xl leading-tight font-extrabold tracking-tight text-awn-900 sm:text-4xl">{t.home.withdrawTitle(min)}</h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-700 sm:text-base">{t.home.withdrawBody}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {[t.methods.bkash, t.methods.nagad, t.methods.rocket].map((m) => (
              <li key={m} className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-awn-800 shadow-sm ring-1 ring-awn-200">
                {m}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/how-it-works" className="btn btn-primary px-5 py-3">
              {t.nav.how}
            </Link>
            <Link href="/dashboard/proofs" className="btn btn-outline px-5 py-3">
              {t.dash.submitProofCta}
            </Link>
          </div>
        </div>
        <div aria-hidden className="hidden justify-center md:flex">
          <div className="flex h-52 w-52 items-center justify-center rounded-full bg-linear-to-br from-gold-300 to-gold-500 shadow-2xl shadow-gold-700/30 ring-8 ring-white">
            <span className="text-8xl font-black text-awn-800">৳</span>
          </div>
        </div>
      </div>
    </div>,
  );

  const trust: [string, ReactNode][] = [
    [
      t.home.trust1,
      <>
        <path d="M19 5 5 19" />
        <circle cx="6.5" cy="6.5" r="2.5" />
        <circle cx="17.5" cy="17.5" r="2.5" />
      </>,
    ],
    [
      t.home.rule2,
      <>
        <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" />
        <path d="m3 8 9 5 9-5M12 13v8" />
      </>,
    ],
    [
      t.home.rule3(min),
      <>
        <path d="M3 7a2 2 0 0 1 2-2h13v4" />
        <path d="M3 7v10a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2Z" />
        <circle cx="16" cy="14" r="1.2" />
      </>,
    ],
    [
      t.home.rule4,
      <>
        <rect x="7" y="2.5" width="10" height="19" rx="2" />
        <path d="M11 18h2" />
      </>,
    ],
  ];

  const steps: [string, string][] = [
    [t.home.step1Title, t.home.step1Body],
    [t.home.step2Title, t.home.step2Body],
    [t.home.step3Title, t.home.step3Body],
    [t.home.step4Title, t.home.step4Body(min)],
  ];

  return (
    <div className="space-y-12 pt-5 pb-6 sm:space-y-14 sm:pt-6">
      {/* Hero slider + account / proof cards + trust strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" data-section="hero">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <HeroCarousel
            slides={slides}
            labels={{
              region: t.home.carouselLabel,
              prev: t.home.prevSlide,
              next: t.home.nextSlide,
              pause: t.home.pause,
              play: t.home.play,
              slide: slides.map((_, i) => t.home.slideOf(f.num(i + 1), f.num(slides.length))),
              goTo: slides.map((_, i) => t.home.goToSlide(f.num(i + 1))),
            }}
          />
          <aside className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {user && wallet ? (
              <div className="flex flex-col justify-between rounded-3xl bg-linear-to-br from-awn-700 to-awn-900 p-6 text-white shadow-lg shadow-awn-900/10">
                <div>
                  <p className="text-sm text-awn-100">{t.home.sideBalance}</p>
                  <p className="mt-1 text-3xl font-extrabold" data-home-balance={wallet.available}>
                    {f.taka(wallet.available)}
                  </p>
                  <p className="mt-1 text-xs text-awn-100/80">{t.dash.minNote(min)}</p>
                </div>
                <Link href="/dashboard/withdraw" className="btn btn-gold mt-5">
                  {t.dash.withdrawBtn}
                </Link>
              </div>
            ) : (
              <div className="flex flex-col justify-between rounded-3xl bg-linear-to-br from-gold-100 to-gold-200 p-6 text-awn-950 ring-1 ring-gold-300">
                <div>
                  <p className="text-lg font-extrabold">{t.home.sideJoinTitle}</p>
                  <p className="mt-1 text-sm text-awn-900/80">{t.home.sideJoinBody}</p>
                </div>
                <div className="mt-5">
                  <Link href="/register" className="btn btn-primary w-full">
                    {t.home.ctaJoin}
                  </Link>
                  <p className="mt-2 text-center text-xs text-awn-900/80">
                    {t.home.haveAccount}{" "}
                    <Link href="/login" className="font-semibold text-awn-800 underline">
                      {t.nav.login}
                    </Link>
                  </p>
                </div>
              </div>
            )}
            <div className="flex flex-col justify-between rounded-3xl bg-white p-6 ring-1 ring-slate-200">
              <div>
                <p className="text-lg font-bold text-slate-900">{t.home.sideProofTitle}</p>
                <p className="mt-1 text-sm text-slate-600">{t.home.sideProofBody}</p>
              </div>
              <Link href="/dashboard/proofs" className="btn btn-outline mt-5">
                {t.dash.submitProofCta}
              </Link>
            </div>
          </aside>
        </div>
        <ul className="mt-4 grid gap-px overflow-hidden rounded-2xl bg-slate-200 ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4" data-section="trust">
          {trust.map(([text, icon]) => (
            <li key={text} className="flex items-center gap-3 bg-white px-4 py-3.5">
              <TrustIcon>{icon}</TrustIcon>
              <span className="text-sm font-semibold text-slate-800">{text}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Category tiles */}
      {categories.length ? (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="categories-title" data-section="categories">
          <SectionHeading id="categories-title" title={t.home.categoriesTitle} href="/deals" linkLabel={t.header.allDeals} />
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {categories.map((c) => (
              <CategoryTile key={c.id} id={c.id} label={t.cat[c.id]} count={c.count} countLabel={f.count(c.count, t.stores.dealsCount)} imageId={byId.get(c.sampleId)?.id ?? null} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Partner stores (FabriLife + Daraz) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="popular-stores" data-section="popular-stores">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-linear-to-br from-awn-800 to-awn-950 p-6 text-white sm:col-span-2">
            <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-gold-500/20 blur-2xl" />
            <div className="relative">
              <p className="text-xs font-bold tracking-[0.2em] text-gold-300 uppercase">{t.home.partnersEyebrow}</p>
              <h2 id="popular-stores" className="mt-2 text-2xl font-extrabold tracking-tight">
                {t.stores.popularTitle}
              </h2>
              <p className="mt-2 max-w-md text-sm text-awn-100">{t.stores.popularSubtitle}</p>
              <ul className="mt-4 space-y-2 text-sm text-awn-50/90">
                {[t.how.rule1, t.how.rule2].map((rule) => (
                  <li key={rule} className="flex gap-2">
                    <span aria-hidden className="font-bold text-gold-400">
                      ✓
                    </span>
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/stores" className="btn btn-gold relative mt-5 self-start">
              {t.stores.viewAll}
            </Link>
          </div>
          {storesList.map((store) => (
            <StoreBox key={store.id} store={store} t={t} f={f} />
          ))}
        </div>
      </section>

      {/* Deal rows */}
      {savings.length ? (
        <DealRow id="savings" title={t.home.savingsTitle} subtitle={t.home.savingsSubtitle} href="/deals?sort=discount" linkLabel={t.home.viewAll} labels={rowLabels}>
          {savings.map(card)}
        </DealRow>
      ) : null}

      {budget.length ? (
        <DealRow
          id="budget"
          title={t.home.underTitle(f.taka(BUDGET_PRICE))}
          subtitle={t.home.underSubtitle}
          href={`/deals?max=${BUDGET_PRICE}&sort=price-asc`}
          linkLabel={t.home.viewAll}
          labels={rowLabels}
        >
          {budget.map(card)}
        </DealRow>
      ) : null}

      {/* Deals by store — Daraz shows "No deals yet" until the admin adds earn links */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="by-store-title" data-section="by-store">
        <SectionHeading id="by-store-title" title={t.home.byStoreTitle} href="/stores" linkLabel={t.stores.allStores} />
        <Tabs
          label={t.home.byStoreTitle}
          items={storesList.map((store) => {
            const items = catalogue.filter((p) => p.storeId === store.id);
            return {
              id: store.slug,
              label: (
                <>
                  {store.name}
                  <span className="rounded-full bg-black/10 px-1.5 text-xs" data-tab-count={store.dealCount}>
                    {f.num(store.dealCount)}
                  </span>
                </>
              ),
              panel: items.length ? (
                <div>
                  <ScrollRow prevLabel={rowLabels.prev} nextLabel={rowLabels.next}>
                    {items.map(card)}
                  </ScrollRow>
                  <Link href={`/stores/${store.slug}`} className="mt-1 inline-flex text-sm font-semibold text-awn-700 hover:underline">
                    {t.stores.storePage(store.name)} →
                  </Link>
                </div>
              ) : (
                <EmptyState
                  title={t.stores.noDeals}
                  description={t.stores.emptyBody}
                  action={
                    <Link href={`/stores/${store.slug}`} className="btn btn-outline">
                      {t.stores.storePage(store.name)}
                    </Link>
                  }
                />
              ),
            };
          })}
        />
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="how-title">
        <SectionHeading id="how-title" title={t.home.howTitle} href="/how-it-works" linkLabel={t.home.learnMore} />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, body], i) => (
            <li key={title} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-awn-700 font-bold text-white">{f.num(i + 1)}</span>
              <h3 className="mt-3 font-semibold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
