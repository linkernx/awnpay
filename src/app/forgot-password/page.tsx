import type { Metadata } from "next";
import { requestResetCodeAction, resetPasswordAction } from "@/app/actions/auth";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "@/components/forgot-password-form";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.forgot.title };
}

export default async function ForgotPasswordPage() {
  const { t } = await getI18n();
  return (
    <AuthShell title={t.forgot.title} subtitle={t.forgot.rules} side={{ title: t.auth.sideTitle, points: [t.auth.side1, t.auth.side2, t.auth.side3] }}>
      <ForgotPasswordForm
        requestAction={requestResetCodeAction}
        resetAction={resetPasswordAction}
        labels={{
          step1: t.forgot.step1,
          step2: t.forgot.step2,
          email: t.auth.email,
          sendCode: t.forgot.sendCode,
          sending: t.forgot.sending,
          code: t.forgot.code,
          newPassword: t.forgot.newPassword,
          confirmPassword: t.forgot.confirmPassword,
          minChars: t.auth.minChars,
          resetBtn: t.forgot.resetBtn,
          resetting: t.forgot.resetting,
          resend: t.forgot.resend,
          changeEmail: t.forgot.changeEmail,
          backToLogin: t.forgot.backToLogin,
          rules: t.forgot.rules,
        }}
      />
    </AuthShell>
  );
}
