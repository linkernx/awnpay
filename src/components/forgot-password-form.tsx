"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import type { FormAction, FormState } from "@/lib/form-state";

type Labels = {
  step1: string;
  step2: string;
  email: string;
  sendCode: string;
  sending: string;
  code: string;
  newPassword: string;
  confirmPassword: string;
  minChars: string;
  resetBtn: string;
  resetting: string;
  resend: string;
  changeEmail: string;
  backToLogin: string;
  rules: string;
};

function Message({ kind, text }: { kind: "ok" | "error"; text: string }) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`rounded-xl border px-3.5 py-2.5 text-sm ${kind === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-awn-200 bg-awn-50 text-awn-800"}`}
    >
      {text}
    </div>
  );
}

/** Two-step reset: 1) email → "Send reset code"  2) 6-digit code + new password + confirm. */
export function ForgotPasswordForm({ labels, requestAction, resetAction }: { labels: Labels; requestAction: FormAction; resetAction: FormAction }) {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [sent, sendCode, sending] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await requestAction(prev, formData);
    if (result.ok) setStep(2);
    return result;
  }, {} as FormState);
  const [reset, submitReset, resetting] = useActionState(resetAction, {} as FormState);

  function onRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setEmail(String(formData.get("email") ?? "").trim());
    startTransition(() => sendCode(formData));
  }

  function resend() {
    const formData = new FormData();
    formData.set("email", email);
    startTransition(() => sendCode(formData));
  }

  function onReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("email", email);
    startTransition(() => submitReset(formData));
  }

  if (step === 1) {
    return (
      <form onSubmit={onRequest} className="space-y-4" data-step="1">
        <p className="text-sm text-slate-600">{labels.step1}</p>
        {sent.error ? <Message kind="error" text={sent.error} /> : null}
        <div>
          <label className="label" htmlFor="fp-email">
            {labels.email}
          </label>
          <input id="fp-email" name="email" type="email" autoComplete="email" required defaultValue={email} className="input" />
        </div>
        <button type="submit" className="btn btn-primary w-full py-3" disabled={sending}>
          {sending ? labels.sending : labels.sendCode}
        </button>
        <p className="text-center text-sm">
          <Link href="/login" className="font-semibold text-awn-700 hover:underline">
            {labels.backToLogin}
          </Link>
        </p>
      </form>
    );
  }

  return (
    <form onSubmit={onReset} className="space-y-4" data-step="2">
      {sent.ok && sent.message ? <Message kind="ok" text={sent.message} /> : null}
      {sent.error ? <Message kind="error" text={sent.error} /> : null}
      <p className="text-sm text-slate-600">{labels.step2.replace("{email}", email)}</p>
      {reset.error ? <Message kind="error" text={reset.error} /> : null}
      <div>
        <label className="label" htmlFor="fp-code">
          {labels.code}
        </label>
        <input
          id="fp-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          className="input text-center font-mono text-2xl tracking-[0.5em]"
          placeholder="••••••"
        />
      </div>
      <div>
        <label className="label" htmlFor="fp-password">
          {labels.newPassword}
        </label>
        <input id="fp-password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
        <p className="hint">{labels.minChars}</p>
      </div>
      <div>
        <label className="label" htmlFor="fp-confirm">
          {labels.confirmPassword}
        </label>
        <input id="fp-confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required className="input" />
      </div>
      <p className="text-xs text-slate-500">{labels.rules}</p>
      <button type="submit" className="btn btn-primary w-full py-3" disabled={resetting}>
        {resetting ? labels.resetting : labels.resetBtn}
      </button>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <button type="button" onClick={resend} disabled={sending} className="font-semibold text-awn-700 hover:underline disabled:opacity-60">
          {sending ? labels.sending : labels.resend}
        </button>
        <button type="button" onClick={() => setStep(1)} className="text-slate-600 hover:underline">
          {labels.changeEmail}
        </button>
      </div>
    </form>
  );
}
