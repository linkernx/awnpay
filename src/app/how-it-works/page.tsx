import type { Metadata } from "next";
import Link from "next/link";
import { MIN_WITHDRAWAL } from "@/lib/config";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.nav.how };
}

export default async function HowItWorksPage() {
  const { t, f } = await getI18n();
  const min = f.taka(MIN_WITHDRAWAL);
  const steps: [string, string][] = [
    [t.home.step1Title, t.home.step1Body],
    [t.home.step2Title, t.home.step2Body],
    [t.home.step3Title, t.home.step3Body],
    [t.home.step4Title, t.home.step4Body(min)],
  ];
  const rules = [t.how.rule1, t.how.rule2, t.how.rule3, t.how.rule4(min), t.how.rule5];
  const faqs: [string, string][] = [
    [t.how.q1, t.how.a1(f.taka(10))],
    [t.how.q2, t.how.a2],
    [t.how.q3, t.how.a3(min)],
    [t.how.q4, t.how.a4],
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.how.title}</h1>
      <p className="mt-4 text-lg text-slate-600">{t.how.intro}</p>

      <ol className="mt-8 space-y-3">
        {steps.map(([title, body], i) => (
          <li key={title} className="card flex gap-4 p-5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-awn-700 font-bold text-white">{f.num(i + 1)}</span>
            <div>
              <p className="font-semibold">{title}</p>
              <p className="mt-1 text-sm text-slate-600">{body}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="mt-12 text-2xl font-bold">{t.how.rulesTitle}</h2>
      <ul className="mt-4 space-y-2">
        {rules.map((rule) => (
          <li key={rule} className="flex items-start gap-3 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-sm text-gold-900">
            <span className="mt-0.5 font-bold">✓</span>
            {rule}
          </li>
        ))}
      </ul>

      <h2 className="mt-12 text-2xl font-bold">{t.how.faqTitle}</h2>
      <div className="mt-4 space-y-3">
        {faqs.map(([q, a]) => (
          <details key={q} className="card group p-5 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
              {q}
              <span className="text-awn-700 transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{a}</p>
          </details>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/deals" className="btn btn-primary px-6 py-3">
          {t.home.ctaDeals}
        </Link>
        <Link href="/register" className="btn btn-outline px-6 py-3">
          {t.home.ctaJoin}
        </Link>
      </div>
    </div>
  );
}
