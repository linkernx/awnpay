import Link from "next/link";
import { Suspense } from "react";
import { logoutAction } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand-logo";
import { HeaderSearch, SearchForm, type SearchLabels } from "@/components/header-search";
import { LangToggle } from "@/components/lang-toggle";
import { MobileNav } from "@/components/mobile-nav";
import { getCurrentUser } from "@/lib/auth";
import { getLogoInfo } from "@/lib/brand";
import { MEMBER_SHARE, MIN_WITHDRAWAL } from "@/lib/config";
import { getWallet, listCategoryCounts, listStores } from "@/lib/data";
import { getI18n } from "@/lib/i18n";

function Search({ id, labels }: { id: string; labels: SearchLabels }) {
  return (
    <Suspense fallback={<SearchForm id={id} labels={labels} />}>
      <HeaderSearch id={id} labels={labels} />
    </Suspense>
  );
}

/**
 * Rokomari-style sticky header: a royal-blue utility strip with the real cashback
 * message, a white main bar (logo + big blue-outlined search + account), and a
 * horizontally scrolling category nav. The whole block stays pinned while scrolling.
 * Every row clips inside its own container — nothing here may widen the page.
 */
export async function SiteHeader() {
  const [{ t, f, locale }, user, logo, categories, storesList] = await Promise.all([
    getI18n(),
    getCurrentUser().catch(() => null),
    getLogoInfo(),
    listCategoryCounts().catch(() => []),
    listStores().catch(() => []),
  ]);
  const wallet = user ? await getWallet(user.id).catch(() => null) : null;
  const isAdmin = user?.role === "admin";
  const balance = f.taka(wallet?.available ?? 0);
  const totalDeals = categories.reduce((sum, c) => sum + c.count, 0);
  const searchLabels: SearchLabels = { label: t.header.searchLabel, placeholder: t.header.searchPlaceholder, button: t.header.searchButton };
  const navItem = "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-medium text-slate-700 transition hover:bg-brand-50 hover:text-brand-800";
  const min = f.taka(MIN_WITHDRAWAL);
  const topStore = storesList.find((s) => s.dealCount > 0 && s.commissionPercent !== null) ?? null;
  const stripMessage = [
    topStore && topStore.commissionPercent !== null ? t.stores.shopLine(topStore.name, f.pct(topStore.commissionPercent * MEMBER_SHARE)) : null,
    t.home.rule3(min),
    `${t.methods.bkash}/${t.methods.rocket}`,
  ]
    .filter((s): s is string => Boolean(s))
    .join("  •  ");
  /* Short strip for phones: the full message truncates mid-word at 390px, so small
     screens show only the strongest fact and the full message appears from sm up. */
  const stripShort =
    topStore && topStore.commissionPercent !== null
      ? t.stores.shopLine(topStore.name, f.pct(topStore.commissionPercent * MEMBER_SHARE))
      : t.home.rule3(min);

  return (
    <div className="sticky top-0 z-40">
      {/* Royal-blue utility strip — gentle gradient for depth */}
      <div className="bg-linear-to-r from-brand-700 via-brand-600 to-brand-500 text-xs font-medium text-white">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <p className="min-w-0 truncate sm:hidden">{stripShort}</p>
          <p className="hidden min-w-0 truncate sm:block">{stripMessage}</p>
          <nav aria-label={t.header.helpNav} className="hidden shrink-0 items-center gap-5 md:flex">
            <Link href="/how-it-works" className="transition hover:text-brand-100">
              {t.nav.how}
            </Link>
            <Link href="/dashboard/proofs" className="transition hover:text-brand-100">
              {t.dash.submitProofCta}
            </Link>
            <Link href="/dashboard/withdraw" className="transition hover:text-brand-100">
              {t.dash.navWithdraw}
            </Link>
          </nav>
        </div>
      </div>

      {/* White main bar: logo, big search, account */}
      <header className="relative border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:h-[72px] sm:px-6 lg:gap-6 lg:px-8">
          <Link href="/" aria-label={t.nav.home} className="flex min-w-0 shrink-0 items-center">
            <BrandLogo logo={logo} />
          </Link>

          <div className="hidden min-w-0 flex-1 md:block">
            <div className="mx-auto max-w-2xl">
              <Search id="search-desktop" labels={searchLabels} />
            </div>
          </div>

          <div className="ml-auto flex min-w-0 items-center gap-2 md:ml-0">
            <div className="hidden items-center gap-2 lg:flex">
              {user ? (
                <>
                  {isAdmin ? (
                    <Link href="/admin" className="btn btn-ghost">
                      {t.nav.admin}
                    </Link>
                  ) : null}
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-800 transition hover:border-brand-300"
                  >
                    <span className="text-xs font-medium text-brand-600">{t.nav.balance}</span>
                    {balance}
                  </Link>
                  <form action={logoutAction}>
                    <button type="submit" className="btn btn-ghost">
                      {t.nav.logout}
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/login" className="btn btn-ghost">
                    {t.nav.login}
                  </Link>
                  <Link href="/register" className="btn btn-primary">
                    {t.nav.join}
                  </Link>
                </>
              )}
            </div>
            <LangToggle locale={locale} label={t.nav.language} />
            <div className="lg:hidden">
              <MobileNav
                links={[
                  { href: "/deals", label: t.header.allDeals },
                  { href: "/stores", label: t.nav.stores },
                  { href: "/how-it-works", label: t.nav.how },
                ]}
                user={user ? { isAdmin, balance } : null}
                labels={{
                  open: t.nav.openMenu,
                  close: t.nav.closeMenu,
                  wallet: t.nav.dashboard,
                  admin: t.dash.adminConsole,
                  logout: t.nav.logout,
                  login: t.nav.login,
                  join: t.nav.join,
                }}
              />
            </div>
          </div>
        </div>
        <div className="px-4 pb-3 sm:px-6 md:hidden">
          <Search id="search-mobile" labels={searchLabels} />
        </div>
      </header>

      {/* Category nav — scrolls horizontally inside its own container */}
      <nav aria-label={t.header.categoriesNav} className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-11 max-w-7xl items-center gap-1 overflow-x-auto px-4 text-sm whitespace-nowrap [scrollbar-width:none] sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden">
          <Link
            href="/deals"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-600 px-3.5 py-1.5 font-semibold text-white transition hover:bg-brand-700"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            {t.header.allCategories}
            <span className="rounded-full bg-white/25 px-1.5 text-xs font-bold">{f.num(totalDeals)}</span>
          </Link>
          {categories.map((c) => (
            <Link key={c.id} href={`/deals?category=${c.id}`} className={navItem} data-nav-category={c.id}>
              {t.cat[c.id]}
              <span className="text-xs text-slate-400">{f.num(c.count)}</span>
            </Link>
          ))}
          <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-slate-200" />
          <Link href="/stores" className={navItem}>
            {t.nav.stores}
          </Link>
          <Link href="/how-it-works" className={`${navItem} md:hidden`}>
            {t.nav.how}
          </Link>
        </div>
      </nav>
    </div>
  );
}
