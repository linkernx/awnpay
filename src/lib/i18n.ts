import { cookies } from "next/headers";
import { cache } from "react";
import { DICTS, type Dict, type Locale } from "@/lib/dictionary";
import { formatters } from "@/lib/format";

export const LOCALE_COOKIE = "awn_lang";
export type { Dict, Locale };

export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return value === "bn" ? "bn" : "en";
});

/** Current language, its dictionary and locale-aware formatters (Bengali digits in বাংলা). */
export async function getI18n() {
  const locale = await getLocale();
  return { locale, t: DICTS[locale], f: formatters(locale) };
}

export type I18n = Awaited<ReturnType<typeof getI18n>>;
