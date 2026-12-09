"use server";

import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { ensureDb } from "@/db/bootstrap";
import { passwordResets, sessions, users } from "@/db/schema";
import { createSession, destroySession, setPreferenceCookie } from "@/lib/auth";
import { RESET_CODE_MINUTES, RESET_MAX_ATTEMPTS, RESET_RESEND_SECONDS } from "@/lib/config";
import { sendEmail } from "@/lib/email";
import { normalizeDigits, safeNextPath } from "@/lib/format";
import type { FormState } from "@/lib/form-state";
import { getI18n, LOCALE_COOKIE } from "@/lib/i18n";
import { generateResetCode, hashPassword, hashResetCode, safeEqualHex, verifyPassword } from "@/lib/password";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(\+?88)?01[3-9]\d{8}$/;

function field(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function raw(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await ensureDb();
  const { t } = await getI18n();
  const email = field(formData, "email").toLowerCase();
  const password = raw(formData, "password");
  const next = safeNextPath(field(formData, "next"));

  if (!EMAIL_RE.test(email) || !password) return { error: t.auth.errors.emailPassword };
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (user && !user.passwordHash) return { error: t.auth.errors.googleOnly };
  if (!user || !(await verifyPassword(password, user.passwordHash))) return { error: t.auth.errors.invalidLogin };
  if (user.status !== "active") return { error: t.auth.errors.suspended };

  await createSession(user.id);
  redirect(next || (user.role === "admin" ? "/admin" : "/dashboard"));
}

export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await ensureDb();
  const { t } = await getI18n();
  const name = field(formData, "name");
  const email = field(formData, "email").toLowerCase();
  const phone = normalizeDigits(field(formData, "phone")).replace(/[\s-]/g, "");
  const password = raw(formData, "password");
  const confirm = raw(formData, "confirm");

  if (name.length < 2) return { error: t.auth.errors.name };
  if (!EMAIL_RE.test(email)) return { error: t.auth.errors.email };
  if (phone && !PHONE_RE.test(phone)) return { error: t.auth.errors.phone };
  if (password.length < 8) return { error: t.auth.errors.passwordShort };
  if (password !== confirm) return { error: t.auth.errors.passwordMismatch };

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return { error: t.auth.errors.emailTaken };

  const [created] = await db
    .insert(users)
    .values({ name, email, phone: phone || null, passwordHash: await hashPassword(password) })
    .onConflictDoNothing()
    .returning({ id: users.id });
  if (!created) return { error: t.auth.errors.emailTaken };

  await createSession(created.id);
  redirect("/dashboard?welcome=1");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

/** EN / বাংলা toggle. */
export async function setLocaleAction(formData: FormData) {
  const locale = formData.get("locale") === "bn" ? "bn" : "en";
  await setPreferenceCookie(LOCALE_COOKIE, locale, 365);
  revalidatePath("/", "layout");
}

/**
 * Step 1 of "Forgot password": emails a 6-digit code (the email contains only the code).
 * Always reports success so it never reveals whether an email is registered.
 */
export async function requestResetCodeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await ensureDb();
  const { t } = await getI18n();
  const email = field(formData, "email").toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: t.forgot.errors.email };

  const [user] = await db.select({ id: users.id, status: users.status }).from(users).where(eq(users.email, email)).limit(1);
  if (user && user.status === "active") {
    const [latest] = await db
      .select({ createdAt: passwordResets.createdAt })
      .from(passwordResets)
      .where(eq(passwordResets.userId, user.id))
      .orderBy(desc(passwordResets.createdAt))
      .limit(1);
    const tooSoon = latest && Date.now() - latest.createdAt.getTime() < RESET_RESEND_SECONDS * 1000;
    if (!tooSoon) {
      // Only the newest code is ever valid.
      await db
        .update(passwordResets)
        .set({ voidedAt: new Date() })
        .where(and(eq(passwordResets.userId, user.id), isNull(passwordResets.usedAt), isNull(passwordResets.voidedAt)));
      const code = generateResetCode();
      await db.insert(passwordResets).values({
        userId: user.id,
        codeHash: hashResetCode(user.id, code),
        expiresAt: new Date(Date.now() + RESET_CODE_MINUTES * 60_000),
      });
      await sendEmail({ to: email, subject: t.forgot.emailSubject, text: code, kind: "reset_code" });
    }
  }
  return { ok: true, at: Date.now(), message: t.forgot.sent };
}

/** Step 2: verify code (30 min, one-time, void after 5 wrong attempts) and set the new password. */
export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await ensureDb();
  const { t } = await getI18n();
  const email = field(formData, "email").toLowerCase();
  const code = normalizeDigits(field(formData, "code")).replace(/\s/g, "");
  const password = raw(formData, "password");
  const confirm = raw(formData, "confirm");

  if (!EMAIL_RE.test(email)) return { error: t.forgot.errors.email };
  if (!/^\d{6}$/.test(code)) return { error: t.forgot.errors.codeFormat };
  if (password.length < 8) return { error: t.auth.errors.passwordShort };
  if (password !== confirm) return { error: t.auth.errors.passwordMismatch };

  const [user] = await db.select({ id: users.id, status: users.status }).from(users).where(eq(users.email, email)).limit(1);
  if (!user || user.status !== "active") return { error: t.forgot.errors.invalidCode };

  const [reset] = await db
    .select()
    .from(passwordResets)
    .where(and(eq(passwordResets.userId, user.id), isNull(passwordResets.usedAt), isNull(passwordResets.voidedAt)))
    .orderBy(desc(passwordResets.createdAt))
    .limit(1);
  if (!reset || reset.expiresAt.getTime() < Date.now() || reset.attempts >= RESET_MAX_ATTEMPTS) {
    return { error: t.forgot.errors.invalidCode };
  }

  if (!safeEqualHex(reset.codeHash, hashResetCode(user.id, code))) {
    const [updated] = await db
      .update(passwordResets)
      .set({ attempts: sql`${passwordResets.attempts} + 1` })
      .where(eq(passwordResets.id, reset.id))
      .returning({ attempts: passwordResets.attempts });
    if (updated && updated.attempts >= RESET_MAX_ATTEMPTS) {
      await db.update(passwordResets).set({ voidedAt: new Date() }).where(eq(passwordResets.id, reset.id));
    }
    return { error: t.forgot.errors.invalidCode };
  }

  const used = await db
    .update(passwordResets)
    .set({ usedAt: new Date() })
    .where(and(eq(passwordResets.id, reset.id), isNull(passwordResets.usedAt), isNull(passwordResets.voidedAt)))
    .returning({ id: passwordResets.id });
  if (!used.length) return { error: t.forgot.errors.invalidCode };

  await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, user.id));
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  redirect("/login?reset=1");
}
