import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orderProofs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Order screenshot — visible only to the member who submitted it and to the admin. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const proofId = Number(id);
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!Number.isInteger(proofId) || proofId <= 0) return new Response("Not found", { status: 404 });

  const [proof] = await db
    .select({ userId: orderProofs.userId, screenshot: orderProofs.screenshot, mime: orderProofs.screenshotMime })
    .from(orderProofs)
    .where(eq(orderProofs.id, proofId))
    .limit(1);
  if (!proof || (proof.userId !== user.id && user.role !== "admin")) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(proof.screenshot), {
    headers: { "Content-Type": proof.mime, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" },
  });
}
