import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requestOrigin } from "@/lib/auth";
import { safeNextPath } from "@/lib/format";
import { GOOGLE_STATE_COOKIE, googleConfig, googleRedirectUri, pkceChallenge } from "@/lib/google";
import { randomToken } from "@/lib/password";

export const dynamic = "force-dynamic";

/** Starts Google sign-in (OAuth 2.0 authorization code + PKCE). */
export async function GET(request: Request) {
  const config = googleConfig();
  if (!config) redirect("/login?error=google_unavailable");

  const next = safeNextPath(new URL(request.url).searchParams.get("next"), "");
  const origin = await requestOrigin();
  const state = randomToken();
  const verifier = randomToken();

  (await cookies()).set(GOOGLE_STATE_COOKIE, JSON.stringify({ state, verifier, next }), {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    path: "/",
    maxAge: 600,
  });

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", googleRedirectUri(origin));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", pkceChallenge(verifier));
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  redirect(url.toString());
}
