import { and, eq, gt, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { ensureDb } from "@/db/bootstrap";
import { sessions, users, type UserRole, type UserStatus } from "@/db/schema";
import { SESSION_COOKIE, SESSION_DAYS } from "@/lib/config";
import { randomToken, sha256 } from "@/lib/password";

export type CurrentUser = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  hasPassword: boolean;
  googleLinked: boolean;
  createdAt: Date;
};

/** Current signed-in user (memoised per request). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  await ensureDb();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      status: users.status,
      hasPassword: sql<boolean>`${users.passwordHash} is not null`,
      googleLinked: sql<boolean>`${users.googleId} is not null`,
      createdAt: users.createdAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);

  if (!row || row.status !== "active") return null;
  return { ...row, hasPassword: Boolean(row.hasPassword), googleLinked: Boolean(row.googleLinked) };
});

export async function requireUser(nextPath = "/dashboard"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/admin")}`);
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}

/**
 * Cookie attributes. Over HTTPS: SameSite=None + Secure + Partitioned, so sessions also work
 * when the app is embedded in a preview iframe. Over plain HTTP (local): SameSite=Lax.
 */
export async function cookieSecurity() {
  const h = await headers();
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return proto === "https"
    ? { secure: true, sameSite: "none" as const, partitioned: true }
    : { secure: false, sameSite: "lax" as const };
}

export async function setPreferenceCookie(name: string, value: string, days: number) {
  const security = await cookieSecurity();
  (await cookies()).set(name, value, { path: "/", maxAge: days * 86_400, ...security });
}

export async function createSession(userId: number) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt });
  const security = await cookieSecurity();
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, path: "/", expires: expiresAt, ...security });
}

export async function currentSessionId(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? sha256(token) : null;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
  const security = await cookieSecurity();
  store.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0, ...security });
}

/** Absolute origin of the current request (respects the preview proxy headers). */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(",")[0].trim();
  const proto = (h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https")).split(",")[0].trim();
  return `${proto}://${host}`;
}
