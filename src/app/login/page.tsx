import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions/auth";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, SubmitButton } from "@/components/forms";
import { GoogleButton } from "@/components/google-button";
import { Alert } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { firstParam, safeNextPath } from "@/lib/format";
import { googleConfig } from "@/lib/google";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.nav.login };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = safeNextPath(firstParam(sp.next));
  const [{ t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  if (user) redirect(next || (user.role === "admin" ? "/admin" : "/dashboard"));

  const errorKey = firstParam(sp.error);
  const errors: Record<string, string> = {
    google_unavailable: t.auth.errors.googleUnavailable,
    google_failed: t.auth.errors.googleFailed,
    google_unverified: t.auth.errors.googleUnverified,
    suspended: t.auth.errors.suspended,
  };

  return (
    <AuthShell title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle} side={{ title: t.auth.sideTitle, points: [t.auth.side1, t.auth.side2, t.auth.side3] }}>
      <div className="space-y-4">
        {firstParam(sp.reset) === "1" ? <Alert kind="ok">{t.auth.resetDone}</Alert> : null}
        {errors[errorKey] ? <Alert kind="error">{errors[errorKey]}</Alert> : null}
        {googleConfig() ? <GoogleButton label={t.auth.google} next={next} orLabel={t.auth.or} /> : null}
        <ActionForm action={loginAction} className="space-y-4">
          <input type="hidden" name="next" value={next} />
          <div>
            <label className="label" htmlFor="email">
              {t.auth.email}
            </label>
            <input id="email" name="email" type="email" autoComplete="email" required className="input" />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="label" htmlFor="password">
                {t.auth.password}
              </label>
              <Link href="/forgot-password" className="mb-1.5 text-xs font-semibold text-awn-700 hover:underline">
                {t.auth.forgot}
              </Link>
            </div>
            <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
          </div>
          <SubmitButton className="btn btn-primary w-full py-3" pendingLabel={t.auth.loggingIn}>
            {t.auth.loginBtn}
          </SubmitButton>
        </ActionForm>
        <p className="pt-2 text-center text-sm text-slate-600">
          {t.auth.noAccount}{" "}
          <Link href="/register" className="font-semibold text-awn-700 hover:underline">
            {t.auth.createAccount}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
