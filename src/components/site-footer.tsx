import Link from "next/link";
import { getI18n } from "@/lib/i18n";

export async function SiteFooter() {
  const { t, f } = await getI18n();
  const payouts = [t.methods.bkash, t.methods.nagad, t.methods.rocket];
  return (
    <footer className="mt-16 rounded-t-[28px] bg-[#fff6e9] ring-1 ring-orange-100/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <p className="text-lg font-extrabold text-brand-700">
            AwnPay <span className="ml-1 text-xs font-semibold tracking-[0.3em] text-slate-400 uppercase">Cashback</span>
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">{t.footer.about}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {payouts.map((m) => (
              <span key={m} className="rounded-full border border-orange-100 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600">
                {m}
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">{t.footer.explore}</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link className="hover:text-brand-700" href="/deals">{t.nav.deals}</Link></li>
            <li><Link className="hover:text-brand-700" href="/stores">{t.nav.stores}</Link></li>
            <li><Link className="hover:text-brand-700" href="/how-it-works">{t.nav.how}</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">{t.footer.account}</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link className="hover:text-brand-700" href="/register">{t.nav.join}</Link></li>
            <li><Link className="hover:text-brand-700" href="/login">{t.nav.login}</Link></li>
            <li><Link className="hover:text-brand-700" href="/dashboard">{t.nav.dashboard}</Link></li>
            <li><Link className="hover:text-brand-700" href="/dashboard/proofs">{t.dash.submitProofCta}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-orange-100/70 px-4 py-5 text-center text-xs text-slate-500">{t.footer.rights(f.num(new Date().getFullYear()).replace(/,/g, ""))}</div>
    </footer>
  );
}
