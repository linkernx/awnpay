import type { Metadata } from "next";
import { changePasswordAction } from "@/app/actions/user";
import { ActionForm, SubmitButton } from "@/components/forms";
import { StatusBadge } from "@/components/ui";
import { requestOrigin, requireAdmin } from "@/lib/auth";
import { MEMBER_SHARE, MIN_WITHDRAWAL } from "@/lib/config";
import { emailProvider } from "@/lib/email";
import { googleConfig, googleRedirectUri } from "@/lib/google";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.navSettings };
}

export default async function AdminSettingsPage() {
  const admin = await requireAdmin();
  const [{ t, f }, origin] = await Promise.all([getI18n(), requestOrigin()]);
  const s = t.admin.se;
  const provider = emailProvider();

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <section className="card p-6">
          <h2 className="text-lg font-bold">{s.account}</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-slate-500">{s.loginEmail}</dt>
              <dd className="font-semibold break-all text-slate-900">{admin.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">{t.admin.navSettings}</dt>
              <dd className="text-slate-700">{s.access}</dd>
            </div>
          </dl>
        </section>
        <section className="card p-6">
          <h2 className="text-lg font-bold">{s.passwordTitle}</h2>
          <p className="mt-1 text-sm text-slate-500">{s.passwordNote}</p>
          <ActionForm action={changePasswordAction} resetOnSuccess className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="current">
                {t.account.current}
              </label>
              <input id="current" name="current" type="password" autoComplete="current-password" required className="input" />
            </div>
            <div>
              <label className="label" htmlFor="password">
                {t.account.newPassword}
              </label>
              <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
              <p className="hint">{t.auth.minChars}</p>
            </div>
            <div>
              <label className="label" htmlFor="confirm">
                {t.account.confirm}
              </label>
              <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className="input" />
            </div>
            <SubmitButton pendingLabel={t.account.updating}>{t.account.update}</SubmitButton>
          </ActionForm>
        </section>
      </div>

      <div className="space-y-6">
        <section className="card p-6">
          <h2 className="text-lg font-bold">{s.rules}</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">{s.minWithdrawal}</dt>
              <dd className="font-semibold" data-min-withdrawal={MIN_WITHDRAWAL}>
                {f.taka(MIN_WITHDRAWAL)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">{s.share}</dt>
              <dd className="text-right font-semibold" data-share={MEMBER_SHARE}>
                {s.shareValue}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">{s.payouts}</dt>
              <dd className="font-semibold">
                {t.methods.bkash} · {t.methods.nagad} · {t.methods.rocket}
              </dd>
            </div>
          </dl>
        </section>
        <section className="card p-6">
          <h2 className="text-lg font-bold">{s.integrations}</h2>
          <div className="mt-4 space-y-4 text-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{s.google}</p>
                {googleConfig() ? <StatusBadge status="approved" label={s.enabled} /> : <StatusBadge status="pending" label="—" />}
              </div>
              {googleConfig() ? null : <p className="mt-1 text-slate-600">{s.googleOff}</p>}
              <p className="mt-2 text-xs text-slate-500">{s.redirectUri}</p>
              <code className="mt-1 block rounded-lg bg-slate-50 px-3 py-2 text-xs break-all text-slate-700">{googleRedirectUri(origin)}</code>
            </div>
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{s.email}</p>
                {provider ? <StatusBadge status="approved" label={`${s.enabled} (${provider})`} /> : <StatusBadge status="pending" label="—" />}
              </div>
              {provider ? null : <p className="mt-1 text-slate-600">{s.emailOff}</p>}
            </div>
          </div>
        </section>
        <section className="card p-6">
          <h2 className="text-lg font-bold">{s.source}</h2>
          <p className="mt-1 text-sm text-slate-600">{s.sourceNote}</p>
          <a href="/api/admin/source" download className="btn btn-primary mt-4">
            {s.download}
          </a>
        </section>
      </div>
    </div>
  );
}
