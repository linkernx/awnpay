import type { ReactNode } from "react";

export function AuthShell({ title, subtitle, side, children }: { title: string; subtitle: string; side: { title: string; points: string[] }; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_1.1fr] md:py-16 lg:px-8">
      <div className="hidden flex-col justify-between rounded-3xl bg-linear-to-br from-awn-700 to-awn-900 p-8 text-white md:flex">
        <p className="text-3xl leading-tight font-extrabold">{side.title}</p>
        <ul className="mt-10 space-y-3 text-sm text-awn-50/90">
          {side.points.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-500 text-[11px] font-bold text-awn-950">✓</span>
              {item}
            </li>
          ))}
        </ul>
      </div>
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
