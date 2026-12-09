import Link from "next/link";
import type { ReactNode } from "react";
import { ScrollRow } from "@/components/scroll-row";

/** Card width inside a horizontal row: ~2 cards on phones, 3 / 4 / 5 on larger screens. */
export const ROW_CARD =
  "w-[calc(46%_-_0.375rem)] shrink-0 snap-start sm:w-[calc(33.333%_-_0.5rem)] md:w-[calc(25%_-_0.5625rem)] lg:w-[calc(20%_-_0.6rem)]";

/** Homepage section heading: bold black title with a blue accent bar and an optional outlined "See All" button top-right. */
export function SectionHeading({ id, title, subtitle, href, linkLabel }: { id?: string; title: ReactNode; subtitle?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="flex items-center gap-2.5 text-[1.35rem] font-bold tracking-tight text-slate-900 sm:text-[1.7rem]">
          <span aria-hidden className="h-7 w-1.5 shrink-0 rounded-full bg-brand-600" />
          {title}
        </h2>
        {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
      </div>
      {href && linkLabel ? (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-brand-600 bg-white px-3.5 py-1.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
        >
          {linkLabel} <span aria-hidden>→</span>
        </Link>
      ) : null}
    </div>
  );
}

/** A titled, horizontally scrolling row of deal cards. */
export function DealRow({
  id,
  title,
  subtitle,
  href,
  linkLabel,
  labels,
  children,
}: {
  id: string;
  title: ReactNode;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  labels: { prev: string; next: string };
  children: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" data-deal-row={id} aria-labelledby={`${id}-title`}>
      <SectionHeading id={`${id}-title`} title={title} subtitle={subtitle} href={href} linkLabel={linkLabel} />
      <ScrollRow prevLabel={labels.prev} nextLabel={labels.next}>
        {children}
      </ScrollRow>
    </section>
  );
}
