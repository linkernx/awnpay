import type { Metadata } from "next";
import { changePasswordAction, updateProfileAction } from "@/app/actions/user";
import { ActionForm, SubmitButton } from "@/components/forms";
import { StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.dash.navAccount };
}

export default async function AccountPage() {
  const user = await requireUser("/dashboard/account");
  const { t, f } = await getI18n();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{t.account.profile}</h2>
          {user.googleLinked ? <StatusBadge status="info" label={t.account.googleLinked} /> : null}
        </div>
        <p className="mt-1 text-sm text-slate-500">{t.account.memberSince(f.date(user.createdAt))}</p>
        <ActionForm action={updateProfileAction} className="mt-5 space-y-4">
          <div>
            <label className="label" htmlFor="email">
              {t.auth.email}
            </label>
            <input id="email" value={user.email} readOnly disabled className="input bg-slate-50 text-slate-500" />
          </div>
          <div>
            <label className="label" htmlFor="name">
              {t.auth.name}
            </label>
            <input id="name" name="name" required defaultValue={user.name} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="phone">
              {t.auth.phone}
            </label>
            <input id="phone" name="phone" type="tel" defaultValue={user.phone ?? ""} className="input" placeholder="01XXXXXXXXX" />
          </div>
          <SubmitButton pendingLabel={t.common.saving}>{t.account.saveProfile}</SubmitButton>
        </ActionForm>
      </section>

      <section className="card p-6">
        <h2 className="text-lg font-bold">{user.hasPassword ? t.account.changePassword : t.account.setPassword}</h2>
        <p className="mt-1 text-sm text-slate-500">{user.hasPassword ? t.account.signOutNote : t.account.googleNote}</p>
        <ActionForm action={changePasswordAction} resetOnSuccess className="mt-5 space-y-4">
          {user.hasPassword ? (
            <div>
              <label className="label" htmlFor="current">
                {t.account.current}
              </label>
              <input id="current" name="current" type="password" autoComplete="current-password" required className="input" />
            </div>
          ) : null}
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
  );
}
