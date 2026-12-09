import type { Metadata } from "next";
import { setUserStatusAction } from "@/app/actions/admin";
import { ConfirmButton, SubmitButton } from "@/components/forms";
import { EmptyState, StatusBadge } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { OWNER_ADMIN_EMAIL } from "@/lib/config";
import { listUsersAdmin } from "@/lib/data";
import { firstParam } from "@/lib/format";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.navUsers };
}

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const q = firstParam(sp.q).trim();
  const [{ t, f }, members] = await Promise.all([getI18n(), listUsersAdmin(q || undefined)]);
  const u = t.admin.us;

  return (
    <div className="space-y-5">
      <form action="/admin/users" className="flex max-w-lg gap-2">
        <input name="q" defaultValue={q} placeholder={u.searchPlaceholder} className="input" aria-label={u.searchPlaceholder} />
        <button type="submit" className="btn btn-primary">
          {t.common.search}
        </button>
      </form>
      {members.length ? (
        <div className="space-y-3">
          {members.map((m) => {
            const isOwner = m.email === OWNER_ADMIN_EMAIL;
            return (
              <article key={m.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    {m.name} {m.id === admin.id ? <span className="text-xs font-normal text-slate-400">{u.you}</span> : null}
                  </p>
                  <p className="text-sm break-all text-slate-500">
                    {m.email}
                    {m.phone ? ` · ${m.phone}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {u.joined(f.date(m.createdAt))} · {f.count(m.proofs, u.proofs)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {m.role === "admin" ? <StatusBadge status="admin" label={t.status.admin} /> : null}
                  {m.googleLinked ? <StatusBadge status="info" label="Google" /> : null}
                  <StatusBadge status={m.status} label={t.status[m.status]} />
                  {isOwner ? (
                    <span className="text-xs text-slate-400">{u.owner}</span>
                  ) : (
                    <form action={setUserStatusAction}>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="status" value={m.status === "active" ? "suspended" : "active"} />
                      {m.status === "active" ? (
                        <ConfirmButton message={u.confirmSuspend(m.name)} className="btn btn-sm btn-outline hover:border-red-400 hover:text-red-700">
                          {u.suspend}
                        </ConfirmButton>
                      ) : (
                        <SubmitButton className="btn btn-sm btn-outline">{u.reactivate}</SubmitButton>
                      )}
                    </form>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState title={u.empty} />
      )}
    </div>
  );
}
