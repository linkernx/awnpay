import { getLogoVariant, type LogoVariant } from "@/lib/brand";

export const dynamic = "force-dynamic";

const VARIANTS: readonly LogoVariant[] = ["logo", "favicon", "apple-icon", "original"];

/** AwnPay logo assets: /brand/logo, /brand/favicon, /brand/apple-icon, /brand/original */
export async function GET(request: Request, { params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  if (!VARIANTS.includes(variant as LogoVariant)) return new Response("Not found", { status: 404 });

  const asset = await getLogoVariant(variant as LogoVariant);
  const versioned = new URL(request.url).searchParams.has("v");
  return new Response(new Uint8Array(asset.body), {
    headers: {
      "Content-Type": asset.contentType,
      "Cache-Control": versioned ? "public, max-age=31536000, immutable" : "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
