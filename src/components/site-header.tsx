import Link from "next/link";
import { Suspense } from "react";
import { logoutAction } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand-logo";
import { HeaderSearch, SearchForm, type SearchLabels } from "@/components/header-search";
import { LangToggle } from "@/components/lang-toggle";
import { MobileNav } from "@/components/mobile-nav";
import { getCurrentUser } from "@/lib/auth";
import { getLogoInfo } from "@/lib/brand";
import { MIN_WITHDRAWAL } from "@/lib/config";
import { getWallet, listCategoryCounts } from "@/lib/data";
import { getI18n } from "@/lib/i18n";

function Search({ id, labels }: { id: string; labels: SearchLabels }) {
  return (
    <Suspense fallback={<SearchForm id={id} labels={labels} />}>
      <HeaderSearch id={id} labels={labels} />
    </Suspense>
  );
}

/**
 * Three-part header: info strip, sticky main bar (AwnPay logo + deal search + account),
 * and a category bar built from the real deal categories with live counts.
 */
export async function SiteHeader() {
  const [{ t, f, locale }, user, logo, categories] = await Promise.all([
    getI18n(),
    getCurrentUser().catch(() => null),
    getLogoInfo(),
    listCategoryCounts().catch(() => []),
  ]);
  const wallet = user ? await getWallet(user.id).catch(() => null) : null;
  const isAdmin = user?.role === "admin";
  const balance = f.taka(wallet?.available ?? 0);
  const totalDeals = categories.reduce((sum, c) => sum + c.count, 0);
  const searchLabels: SearchLabels = { label: t.header.searchLabel, placeholder: t.header.searchPlaceholder, button: t.header.searchButton };
  const navItem = "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-medium text-slate-700 transition hover:bg-brand-50 hover:text-brand-800";

  return (
    <>
      <div className="hidden bg-lavender text-xs font-medium text-[#4a3a6b] md:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <p className="truncate">{t.header.strip(f.taka(MIN_WITHDRAWAL))}</p>
          <nav aria-label={t.header.helpNav} className="flex shrink-0 items-center gap-5">
            <Link href="/how-it-works" className="transition hover:text-brand-600">
              {t.nav.how}
            </Link>
            <Link href="/dashboard/proofs" className="transition hover:text-brand-600">
              {t.dash.submitProofCta}
            </Link>
            <Link href="/dashboard/withdraw" className="transition hover:text-brand-600">
              {t.dash.navWithdraw}
            </Link>
          </nav>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-orange-100/70 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:h-[72px] sm:px-6 lg:gap-6 lg:px-8">
          <Link href="/" aria-label={t.nav.home} className="flex shrink-0 items-center">
            <BrandLogo logo={logo} />
          </Link>

          <div className="hidden min-w-0 flex-1 md:block">
            <div className="mx-auto max-w-2xl">
              <Search id="search-desktop" labels={searchLabels} />
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2 md:ml-0">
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

      <nav aria-label={t.header.categoriesNav} className="border-b border-orange-100/70 bg-cream">
        <div className="mx-auto flex h-11 max-w-7xl items-center gap-1 overflow-x-auto px-4 text-sm whitespace-nowrap [scrollbar-width:none] sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden">
          <Link href="/deals" className={`${navItem} font-semibold text-brand-800`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            {t.header.allDeals}
            <span className="rounded-full bg-brand-100 px-1.5 text-xs font-bold text-brand-800">{f.num(totalDeals)}</span>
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
    </>
  );
}
