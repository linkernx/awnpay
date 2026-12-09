"use client";

import { useSearchParams } from "next/navigation";

export type SearchLabels = { label: string; placeholder: string; button: string };

/** Deal search box (plain GET form to /deals — works without JavaScript). */
export function SearchForm({ id, labels, defaultValue = "" }: { id: string; labels: SearchLabels; defaultValue?: string }) {
  return (
    <form
      action="/deals"
      method="get"
      role="search"
      className="flex w-full items-stretch overflow-hidden rounded-full border border-orange-100 bg-[#fff8ef] shadow-sm transition focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-500/15"
    >
      <label htmlFor={id} className="sr-only">
        {labels.label}
      </label>
      <input
        id={id}
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={labels.placeholder}
        maxLength={60}
        autoComplete="off"
        enterKeyHint="search"
        className="min-w-0 flex-1 bg-transparent px-5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
      />
      <button type="submit" aria-label={labels.button} className="m-1 inline-flex shrink-0 items-center gap-2 rounded-full bg-brand-500 px-4 text-sm font-bold text-white transition hover:bg-brand-600">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span className="hidden sm:inline">{labels.button}</span>
      </button>
    </form>
  );
}

/** Header search, prefilled with the current ?q= so the results page keeps the query visible. */
export function HeaderSearch(props: { id: string; labels: SearchLabels }) {
  const q = useSearchParams().get("q") ?? "";
  return <SearchForm key={q} {...props} defaultValue={q} />;
}
