import { eq } from "drizzle-orm";
import sharp from "sharp";
import { db } from "@/db";
import { ensureDb } from "@/db/bootstrap";
import { products } from "@/db/schema";

export const dynamic = "force-dynamic";

const globalForImages = globalThis as typeof globalThis & { __awnpayImages?: Map<string, Buffer> };
const cache = (globalForImages.__awnpayImages ??= new Map<string, Buffer>());

/**
 * Serves a deal's real product image (from its imageUrl) resized for fast mobile loading.
 * Falls back to redirecting to the original image URL if it can't be fetched.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) return new Response("Not found", { status: 404 });

  await ensureDb();
  const [product] = await db.select({ imageUrl: products.imageUrl }).from(products).where(eq(products.id, productId)).limit(1);
  if (!product) return new Response("Not found", { status: 404 });

  const key = `${productId}|${product.imageUrl}`;
  let body = cache.get(key);
  if (!body) {
    try {
      const res = await fetch(product.imageUrl, {
        signal: AbortSignal.timeout(12_000),
        headers: { Accept: "image/*", "User-Agent": "Mozilla/5.0 (compatible; AwnPay/1.0)" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const input = Buffer.from(await res.arrayBuffer());
      body = await sharp(input, { failOn: "none" })
        .rotate()
        .resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      if (cache.size > 300) cache.clear();
      cache.set(key, body);
    } catch {
      return Response.redirect(product.imageUrl, 302);
    }
  }
  return new Response(new Uint8Array(body), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
  });
}
