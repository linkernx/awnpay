import type { Metadata } from "next";
import { Alert, EmptyState, StatusBadge } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { listEmails } from "@/lib/data";
import { emailProvider } from "@/lib/email";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.navEmails };
}

export default async function AdminEmailsPage() {
  await requireAdmin();
  const [{ t, f }, emails] = await Promise.all([getI18n(), listEmails(100)]);
  const provider = emailProvider();
  const e = t.admin.em;
  const statusInfo = (status: string) =>
    status === "sent" ? { tone: "approved", label: e.sent } : status === "failed" ? { tone: "rejected", label: e.failed } : { tone: "pending", label: e.notConfigured };

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600">{e.intro}</p>
      {provider ? <Alert kind="ok">{e.providerOk(provider)}</Alert> : <Alert kind="info">{e.providerMissing}</Alert>}
      {emails.length ? (
        <div className="card overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {emails.map((m) => {
              const info = statusInfo(m.status);
              const showCode = m.status !== "sent";
              return (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{m.toEmail}</p>
                    <p className="truncate text-xs text-slate-500">
                      {m.subject} · {f.dateTime(m.createdAt)}
                      {m.error ? ` · ${m.error}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm tracking-widest text-slate-700" title={e.code}>
                      {showCode ? m.body : `•••••• (${e.hidden})`}
                    </span>
                    <StatusBadge status={info.tone} label={info.label} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <EmptyState title={e.empty} />
      )}
    </div>
  );
}
