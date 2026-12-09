import type { Locale } from "@/lib/dictionary";

const NUMBER = { en: new Intl.NumberFormat("en-IN"), bn: new Intl.NumberFormat("bn-BD") } as const;
const DATE = {
  en: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" }),
  bn: new Intl.DateTimeFormat("bn-BD", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" }),
} as const;
const DATE_TIME = {
  en: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" }),
  bn: new Intl.DateTimeFormat("bn-BD", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" }),
} as const;

/** Locale-aware formatting. Amounts are whole Taka. Bangla uses Bengali digits. */
export function formatters(locale: Locale) {
  const nf = NUMBER[locale];
  return {
    locale,
    num: (n: number) => nf.format(n),
    taka: (n: number) => `${n < 0 ? "-" : ""}৳${nf.format(Math.abs(Math.round(n)))}`,
    pct: (n: number) => `${nf.format(n)}%`,
    /** Number + correctly pluralised label, e.g. count(20, t.stores.dealsCount) → "20 deals" / "২০টি ডিল". */
    count: (n: number, label: (n: number, shown: string) => string) => label(n, nf.format(n)),
    date: (d: Date | string | null | undefined) => (d ? DATE[locale].format(new Date(d)) : "—"),
    dateTime: (d: Date | string | null | undefined) => (d ? DATE_TIME[locale].format(new Date(d)) : "—"),
  };
}
export type Formatters = ReturnType<typeof formatters>;

/** Member cashback: half the commission, rounded to the nearest ৳10. */
export function cashbackFor(price: number, commissionPercent: number): number {
  return Math.round((price * commissionPercent) / 100 / 2 / 10) * 10;
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Converts Bengali digits to ASCII so inputs typed on a Bangla keyboard still validate. */
export function normalizeDigits(input: string): string {
  return input.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

/** Parses a whole-Taka amount ("1,500", "৳ ৫০০"). */
export function parseWholeTaka(input: string, opts: { allowNegative?: boolean } = {}): number | null {
  const cleaned = normalizeDigits(input).replace(/[,৳\s]/g, "").replace(/^−/, "-");
  if (!/^-?\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  if (!Number.isSafeInteger(n)) return null;
  if (!opts.allowNegative && n < 0) return null;
  return n;
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function firstParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

export function safeNextPath(value: string | null | undefined, fallback = ""): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}

/** Whole-number discount from the regular price, e.g. (2149, 2800) → 23. Null when there is no lower price. */
export function discountPct(price: number, oldPrice: number | null | undefined): number | null {
  return oldPrice && oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : null;
}
