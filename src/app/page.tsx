import Link from "next/link";
import type { ReactNode } from "react";
import { CategoryTile, ProductCard, StoreBox } from "@/components/cards";
import { DealRow, ROW_CARD, SectionHeading } from "@/components/deal-row";
import { FaqAccordion } from "@/components/faq-accordion";
import { HeroCarousel } from "@/components/hero-carousel";
import { ScrollRow } from "@/components/scroll-row";
import { getCurrentUser } from "@/lib/auth";
import { MEMBER_SHARE, MIN_WITHDRAWAL } from "@/lib/config";
import { getI18n } from "@/lib/i18n";
import { listCategoryCounts, listProducts, listStores, type ProductRow } from "@/lib/data";
import { discountPct } from "@/lib/format";

const SLIDE = "relative flex min-h-[400px] flex-col justify-between overflow-hidden px-6 pt-10 pb-16 sm:px-10 sm:pt-12 lg:min-h-[440px]";

/** Small green check used in the hero trust row. */
function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

function Photo({ product, className, eager = false }: { product: ProductRow; className: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/img/${product.id}`} alt={product.title} loading={eager ? "eager" : "lazy"} decoding="async" className={className} />
  );
}

/** Full-bleed real product photo behind a slide, washed with white from the left so the text stays readable, plus a soft brand tint at the bottom for depth. */
function SlidePhoto({ product }: { product: ProductRow }) {
  return (
    <>
      <Photo product={product} eager className="absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-white via-white/88 to-white/15" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-brand-900/15 to-transparent" />
    </>
  );
}

/**
 * Homepage — Rokomari-style: sticky blue header, photographic hero carousel, the
 * affiliate (Top Cashback Stores) boxes right up front, a Shop By Category panel, a
 * horizontally scrolling deals row, how-it-works, FAQ and about. Every number, photo
 * and product comes from the real catalogue. No horizontal overflow: every row and
 * carousel clips inside its own container.
 */
export default async function HomePage() {
  const [{ t, f }, user, storesList, categories, catalogue] = await Promise.all([
    getI18n(),
    getCurrentUser(),
    listStores(),
    listCategoryCounts(),
    listProducts(),
  ]);
  const min = f.taka(MIN_WITHDRAWAL);
  const byId = new Map(catalogue.map((p) => [p.id, p]));
  const rowLabels = { prev: t.home.scrollPrev, next: t.home.scrollNext };

  /* ---------------- hero slides ---------------- */
  const showcase = categories
    .map((c) => byId.get(c.sampleId))
    .filter((p): p is ProductRow => Boolean(p))
    .slice(0, 4);
  const top = [...catalogue].sort((a, b) => (discountPct(b.price, b.oldPrice) ?? 0) - (discountPct(a.price, a.oldPrice) ?? 0))[0] ?? null;
  const topOff = top ? discountPct(top.price, top.oldPrice) : null;
  const heroPhoto = showcase[0] ?? null;
  /* Trust row facts for the brand slide — real numbers only, never invented ratings. */
  const topStore = storesList.find((s) => s.dealCount > 0 && s.commissionPercent !== null) ?? null;
  const memberPct = topStore?.commissionPercent != null ? f.pct(topStore.commissionPercent * MEMBER_SHARE) : null;
  const trustItems: string[] = [
    f.count(catalogue.length, t.stores.dealsCount),
    memberPct ? `${memberPct} ${t.stores.cashbackWord}` : "",
    t.home.rule3(min),
  ].filter((s): s is string => Boolean(s));

  const slides: ReactNode[] = [
    <div key="brand" className={`${SLIDE} text-slate-900`}>
      {heroPhoto ? <SlidePhoto product={heroPhoto} /> : <div aria-hidden className="absolute inset-0 bg-linear-to-br from-brand-50 via-white to-slate-100" />}
      <div className="relative">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-brand-800 ring-1 ring-brand-200">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-600" /> {t.home.badge}
        </span>
        <h1 className="mt-4 max-w-xl text-[2rem] leading-[1.12] font-extrabold tracking-tight sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
          {t.home.title1}
          <br />
          <span className="text-brand-600">{t.home.title2}</span>
        </h1>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-700 sm:text-base">{t.home.heroSubtitle}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/deals" className="btn btn-primary px-5 py-3 shadow-md shadow-brand-600/25">
            {t.home.ctaDeals}
          </Link>
          <Link href={user ? "/dashboard" : "/register"} className="btn btn-outline px-5 py-3">
            {user ? t.home.ctaWallet : t.home.ctaJoin}
          </Link>
        </div>
        {trustItems.length ? (
          <ul className="mt-7 flex flex-wrap items-center gap-2" aria-label={t.home.badge}>
            {trustItems.map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm ring-1 ring-slate-200"
              >
                <span className="text-emerald-600">
                  <CheckIcon />
                </span>
                {item}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>,
  ];

  for (const store of storesList) {
    if (store.commissionPercent === null || store.dealCount === 0) continue;
    const commission = store.commissionPercent;
    const photo = catalogue.find((p) => p.storeId === store.id) ?? null;
    slides.push(
      <div key={`store-${store.id}`} className={`${SLIDE} text-slate-900`}>
        {photo ? <SlidePhoto product={photo} /> : <div aria-hidden className="absolute inset-0 bg-linear-to-br from-brand-50 via-white to-slate-100" />}
        <div className="relative">
          {store.logoUrl ? (
            <span className="inline-flex h-12 items-center rounded-xl bg-white px-4 shadow-md ring-1 ring-black/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={store.logoUrl} alt={t.stores.logoAlt(store.name)} className="h-7 w-auto" />
            </span>
          ) : null}
          <h2 className="mt-4 max-w-xl text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
            {t.home.storeSlideTitle(f.pct(commission * MEMBER_SHARE), store.name)}
          </h2>
          <p className="mt-3 max-w-lg text-sm font-medium text-slate-700 sm:text-base">
            {t.home.storeSlideBody(f.count(store.dealCount, t.stores.dealsCount), f.pct(commission))}
          </p>
          <div className="mt-6">
            <Link href={`/stores/${store.slug}`} className="btn btn-primary px-5 py-3">
              {t.home.shopStore(store.name)}
            </Link>
          </div>
        </div>
      </div>,
    );
  }

  if (top) {
    slides.push(
      <div key="saving" className={`${SLIDE} text-slate-900`}>
        <SlidePhoto product={top} />
        <div className="relative">
          <p className="text-xs font-extrabold tracking-[0.2em] text-brand-700 uppercase">{t.home.savingEyebrow}</p>
          <h2 className="mt-3 max-w-xl text-2xl leading-tight font-extrabold sm:text-3xl lg:text-4xl">{top.title}</h2>
          <p className="mt-1 text-sm font-medium text-slate-600">{top.storeName}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="text-4xl font-extrabold">{f.taka(top.price)}</span>
            {top.oldPrice ? <s className="text-lg text-slate-400">{f.taka(top.oldPrice)}</s> : null}
            {topOff ? <span className="rounded-full bg-red-600 px-2.5 py-1 text-sm font-extrabold text-white">{t.product.percentOff(f.pct(topOff))}</span> : null}
          </div>
          <p className="mt-3 inline-flex rounded-full bg-white/85 px-3 py-1.5 text-sm font-bold text-brand-700 ring-1 ring-brand-200">{t.home.plusCashback(f.taka(top.cashback))}</p>
          <div className="mt-6">
            <Link href="/deals?sort=discount" className="btn btn-primary px-5 py-3">
              {t.home.seeSavings}
            </Link>
          </div>
        </div>
      </div>,
    );
  }

  slides.push(
    <div key="withdraw" className={`${SLIDE} bg-linear-to-br from-brand-50 via-white to-brand-100/60 text-slate-900`}>
      <div className="relative">
        <h2 className="max-w-xl text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">{t.home.withdrawTitle(min)}</h2>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-700 sm:text-base">{t.home.withdrawBody}</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {[t.methods.bkash, t.methods.rocket].map((m) => (
            <li key={m} className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand-800 shadow-sm ring-1 ring-brand-200">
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
      <div aria-hidden className="pointer-events-none absolute right-10 bottom-24 hidden md:block">
        <div className="flex h-44 w-44 items-center justify-center rounded-full bg-brand-600 shadow-2xl shadow-brand-700/30 ring-8 ring-white">
          <span className="text-7xl font-black text-white">৳</span>
        </div>
      </div>
    </div>,
  );

  /* ---------------- how it works (3 cards) ---------------- */
  const howSteps: [string, string][] = [
    [t.home.step1Title, t.home.step1Body],
    [t.home.step2Title, t.home.step2Body],
    [t.home.step4Title, `${t.home.step3Body} ${t.home.step4Body(min)}`],
  ];

  const faqs: [string, string][] = [
    [t.how.q0, t.how.a0],
    [t.how.q1, t.how.a1(f.taka(10))],
    [t.how.q2, t.how.a2],
    [t.how.q3, t.how.a3(min)],
    [t.how.q4, t.how.a4],
  ];

  return (
    <div className="space-y-12 pt-5 pb-8 sm:space-y-14 sm:pt-6">
      {/* Hero slider, full width */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" data-section="hero">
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
      </section>

      {/* Affiliate boxes — right up front, on a pale blue panel */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="top-stores" data-section="top-stores">
        <div className="rounded-[20px] bg-linear-to-br from-brand-50 via-[#e9f1ff] to-brand-100/70 px-4 py-6 shadow-soft ring-1 ring-brand-100 sm:rounded-[28px] sm:px-6 sm:py-8">
          <SectionHeading id="top-stores" title={t.stores.topTitle} subtitle={t.stores.popularSubtitle} href="/stores" linkLabel={t.stores.viewAll} />
          <div className="grid gap-4 sm:grid-cols-2">
            {storesList.map((store) => (
              <StoreBox key={store.id} store={store} t={t} f={f} />
            ))}
          </div>
        </div>
      </section>

      {/* Shop By Category — pale lavender-grey panel, horizontal tile row */}
      {categories.length ? (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="categories-title" data-section="categories">
          <div className="rounded-[20px] bg-[#f4f4f8] px-4 py-6 shadow-soft ring-1 ring-slate-200/60 sm:rounded-[28px] sm:px-6 sm:py-7">
            <SectionHeading id="categories-title" title={t.home.categoriesTitle} />
            <ScrollRow prevLabel={rowLabels.prev} nextLabel={rowLabels.next}>
              {categories.map((c) => (
                <CategoryTile key={c.id} id={c.id} label={t.cat[c.id]} count={c.count} countLabel={f.count(c.count, t.stores.dealsCount)} imageId={byId.get(c.sampleId)?.id ?? null} />
              ))}
            </ScrollRow>
          </div>
        </section>
      ) : null}

      {/* Latest deals — horizontally scrolling Rokomari-style cards */}
      <DealRow id="latest-deals" title={t.home.dealsTitle} subtitle={t.home.dealsSubtitle} href="/deals" linkLabel={t.home.viewAll} labels={rowLabels}>
        {catalogue.map((p) => (
          <ProductCard key={p.id} product={p} t={t} f={f} loggedIn={Boolean(user)} returnTo="/deals" className={ROW_CARD} />
        ))}
      </DealRow>

      {/* How AwnPay works */}
      <section className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8" aria-labelledby="how-title">
        <p className="text-xs font-extrabold tracking-[0.2em] text-brand-600 uppercase">{t.home.badge}</p>
        <h2 id="how-title" className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {t.home.howTitle}
        </h2>
        <ol className="mt-8 grid gap-4 text-left sm:grid-cols-3">
          {howSteps.map(([title, body], i) => (
            <li key={title} className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-xl font-black text-white shadow-md shadow-brand-600/25" aria-hidden>
                {f.num(i + 1)}
              </span>
              <h3 className="mt-3 font-bold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-center text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {t.home.faqTitle}
        </h2>
        <div className="mt-6">
          <FaqAccordion items={faqs} />
        </div>
      </section>

      {/* About AwnPay — white card, real facts only */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="about-title">
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm sm:px-10">
          <h2 id="about-title" className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {t.home.aboutTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {t.footer.about} {t.home.trust1} {t.home.rule4}
          </p>
        </div>
      </section>
    </div>
  );
}
