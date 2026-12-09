import { setLocaleAction } from "@/app/actions/auth";
import type { Locale } from "@/lib/dictionary";

/** EN / বাংলা switch (server action; works without JavaScript). */
export function LangToggle({ locale, label }: { locale: Locale; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold shadow-sm">
      {(["en", "bn"] as const).map((option) => (
        <form key={option} action={setLocaleAction}>
          <input type="hidden" name="locale" value={option} />
          <button
            type="submit"
            aria-pressed={locale === option}
            lang={option}
            className={`rounded-lg px-2.5 py-1.5 transition ${locale === option ? "bg-awn-700 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            {option === "en" ? "EN" : "বাংলা"}
          </button>
        </form>
      ))}
    </div>
  );
}
