import Link from "next/link";
import { getI18n } from "@/lib/i18n";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-sm font-semibold tracking-wider text-gold-600 uppercase">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{t.common.notFoundTitle}</h1>
      <p className="mt-3 text-slate-600">{t.common.notFoundBody}</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn btn-primary">
          {t.common.goHome}
        </Link>
        <Link href="/deals" className="btn btn-outline">
          {t.nav.deals}
        </Link>
      </div>
    </div>
  );
}
