import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions/auth";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, SubmitButton } from "@/components/forms";
import { GoogleButton } from "@/components/google-button";
import { getCurrentUser } from "@/lib/auth";
import { googleConfig } from "@/lib/google";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.nav.join };
}

export default async function RegisterPage() {
  const [{ t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  if (user) redirect("/dashboard");
  const optional = <span className="font-normal text-slate-400">({t.common.optional})</span>;

  return (
    <AuthShell title={t.auth.registerTitle} subtitle={t.auth.registerSubtitle} side={{ title: t.auth.sideTitle, points: [t.auth.side1, t.auth.side2, t.auth.side3] }}>
      {googleConfig() ? <GoogleButton label={t.auth.google} next="/dashboard" orLabel={t.auth.or} /> : null}
      <ActionForm action={registerAction} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">
            {t.auth.name}
          </label>
          <input id="name" name="name" autoComplete="name" required className="input" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="email">
              {t.auth.email}
            </label>
            <input id="email" name="email" type="email" autoComplete="email" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="phone">
              {t.auth.phone} {optional}
            </label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" className="input" placeholder="01XXXXXXXXX" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="password">
              {t.auth.password}
            </label>
            <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
            <p className="hint">{t.auth.minChars}</p>
          </div>
          <div>
            <label className="label" htmlFor="confirm">
              {t.auth.confirmPassword}
            </label>
            <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className="input" />
          </div>
        </div>
        <SubmitButton className="btn btn-primary w-full py-3" pendingLabel={t.auth.creating}>
          {t.auth.registerBtn}
        </SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-slate-600">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="font-semibold text-awn-700 hover:underline">
          {t.nav.login}
        </Link>
      </p>
    </AuthShell>
  );
}
