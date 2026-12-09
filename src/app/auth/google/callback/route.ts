import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { ensureDb } from "@/db/bootstrap";
import { users } from "@/db/schema";
import { createSession, requestOrigin } from "@/lib/auth";
import { exchangeGoogleCode, GOOGLE_STATE_COOKIE, googleConfig, googleRedirectUri, type GoogleProfile } from "@/lib/google";

export const dynamic = "force-dynamic";

/** Google redirects here: verify state, exchange the code, then sign in / sign up / link the account. */
export async function GET(request: Request) {
  if (!googleConfig()) redirect("/login?error=google_unavailable");
  await ensureDb();

  const url = new URL(request.url);
  const jar = await cookies();
  const raw = jar.get(GOOGLE_STATE_COOKIE)?.value;
  jar.delete(GOOGLE_STATE_COOKIE);

  let stored: { state?: string; verifier?: string; next?: string } = {};
  try {
    stored = raw ? JSON.parse(raw) : {};
  } catch {
    stored = {};
  }
  const code = url.searchParams.get("code");
  if (url.searchParams.get("error") || !code || !stored.state || !stored.verifier || stored.state !== url.searchParams.get("state")) {
    redirect("/login?error=google_failed");
  }

  let profile: GoogleProfile;
  try {
    profile = await exchangeGoogleCode({ code, verifier: stored.verifier, redirectUri: googleRedirectUri(await requestOrigin()) });
  } catch (error) {
    console.error("[google] sign-in failed", error);
    redirect("/login?error=google_failed");
  }
  if (!profile.emailVerified) redirect("/login?error=google_unverified");

  let [user] = await db.select().from(users).where(eq(users.googleId, profile.sub)).limit(1);
  if (!user) {
    const [byEmail] = await db.select().from(users).where(eq(users.email, profile.email)).limit(1);
    if (byEmail) {
      await db.update(users).set({ googleId: profile.sub }).where(eq(users.id, byEmail.id));
      user = { ...byEmail, googleId: profile.sub };
    } else {
      [user] = await db.insert(users).values({ name: profile.name, email: profile.email, googleId: profile.sub }).returning();
    }
  }
  if (!user || user.status !== "active") redirect("/login?error=suspended");

  await createSession(user.id);
  redirect(stored.next || (user.role === "admin" ? "/admin" : "/dashboard"));
}
