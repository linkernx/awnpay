import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { clicks, products, stores } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** "Buy & earn": records the affiliate click, then sends the member to the affiliate link. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) redirect("/deals");

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/deals")}`);

  const [product] = await db
    .select({ id: products.id, storeId: products.storeId, affiliateUrl: products.affiliateUrl })
    .from(products)
    .innerJoin(stores, eq(products.storeId, stores.id))
    .where(and(eq(products.id, productId), eq(products.isActive, true), eq(stores.isActive, true)))
    .limit(1);
  if (!product) redirect("/deals");

  await db.insert(clicks).values({ userId: user.id, storeId: product.storeId, productId: product.id });
  return new Response(null, { status: 302, headers: { Location: product.affiliateUrl, "Cache-Control": "no-store" } });
}
