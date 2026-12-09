import Link from "next/link";
import type { ReactNode } from "react";
import { initials } from "@/lib/format";

export function StoreAvatar({ name, color, size = "md" }: { name: string; color?: string | null; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "h-8 w-8 rounded-lg text-[11px]", md: "h-12 w-12 rounded-xl text-sm", lg: "h-16 w-16 rounded-2xl text-xl" };
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center font-bold text-white shadow-sm ${sizes[size]}`} style={{ backgroundColor: color || "#025F38" }}>
      {initials(name)}
    </span>
  );
}

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  approved: "bg-awn-50 text-awn-700 ring-awn-200",
  paid: "bg-awn-50 text-awn-700 ring-awn-200",
  active: "bg-awn-50 text-awn-700 ring-awn-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  suspended: "bg-red-50 text-red-700 ring-red-200",
  inactive: "bg-slate-100 text-slate-600 ring-slate-200",
  admin: "bg-gold-50 text-gold-800 ring-gold-200",
  info: "bg-sky-50 text-sky-700 ring-sky-200",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLES[status] ?? STATUS_STYLES.inactive}`}>
      {label}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
  children,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "green" | "gold";
  children?: ReactNode;
}) {
  const tones = {
    default: "card",
    green: "rounded-2xl bg-linear-to-br from-awn-700 to-awn-900 text-white shadow-lg shadow-awn-900/10",
    gold: "rounded-2xl border border-gold-200 bg-gold-50",
  };
  return (
    <div className={`${tones[tone]} p-5`}>
      <p className={`text-sm font-medium ${tone === "green" ? "text-awn-100" : "text-slate-500"}`}>{label}</p>
      <p className={`mt-2 text-2xl font-bold tracking-tight ${tone === "green" ? "text-white" : "text-slate-900"}`}>{value}</p>
      {hint ? <p className={`mt-1 text-xs ${tone === "green" ? "text-awn-100/80" : "text-slate-500"}`}>{hint}</p> : null}
      {children}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      <p className="font-semibold text-slate-800">{title}</p>
      {description ? <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function FilterTabs({ base, param = "status", current, options }: { base: string; param?: string; current: string; options: { value: string; label: string }[] }) {
  return (
    <div className="mb-5 flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === current;
        return (
          <Link
            key={o.value || "all"}
            href={o.value ? `${base}?${param}=${o.value}` : base}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              active ? "bg-awn-700 text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-awn-300 hover:text-awn-700"
            }`}
          >
            {o.label}
          </Link>
        );
      })}
    </div>
  );
}

export function Alert({ kind, children }: { kind: "ok" | "error" | "info"; children: ReactNode }) {
  const styles = {
    ok: "border-awn-200 bg-awn-50 text-awn-800",
    error: "border-red-200 bg-red-50 text-red-700",
    info: "border-gold-200 bg-gold-50 text-gold-900",
  };
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${styles[kind]}`}>
      {children}
    </div>
  );
}
