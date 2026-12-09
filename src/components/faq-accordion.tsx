/** FAQ accordion — native <details>/<summary>, so it works without JavaScript state. */
export function FaqAccordion({ items }: { items: [string, string][] }) {
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      {items.map(([q, a]) => (
        <details key={q} className="group rounded-[20px] bg-white shadow-soft ring-1 ring-slate-200/60 open:shadow-lift">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 marker:hidden sm:text-base [&::-webkit-details-marker]:hidden">
            {q}
            <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 transition group-open:rotate-180">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </summary>
          <p className="px-5 pb-5 text-sm leading-relaxed text-slate-600">{a}</p>
        </details>
      ))}
    </div>
  );
}
