import { promises as fs } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { cache } from "react";
import sharp from "sharp";
import { db } from "@/db";
import { ensureDb } from "@/db/bootstrap";
import { brandAssets } from "@/db/schema";
import { logoSvgMarkup } from "@/lib/logo-paths";

/**
 * AwnPay logo sources, in priority order:
 *   1. a file uploaded in Admin → Logo (stored byte-for-byte; e.g. awnpay-logo-final.png)
 *   2. a static file at public/brand/awnpay-logo-final.png (or awnpay-logo.png)
 *   3. the built-in logo recreated in code (src/lib/logo-paths.ts)
 */

export const LOGO_KEY = "logo";
export const MAX_LOGO_BYTES = 8 * 1024 * 1024;
export const BUILTIN_LOGO_VERSION = "b1";
export type LogoVariant = "logo" | "favicon" | "apple-icon" | "original";

export type LogoInfo = {
  version: string;
  source: "upload" | "file";
  originalName: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  headerWidth: number | null;
  headerHeight: number | null;
  updatedAt: Date;
};

export type ProcessedLogo = {
  mimeType: string;
  width: number;
  height: number;
  headerPng: Buffer;
  headerWidth: number;
  headerHeight: number;
  faviconPng: Buffer;
  applePng: Buffer;
};

const FORMAT_MIME: Record<string, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  avif: "image/avif",
};
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const TRANSPARENT = { r: 255, g: 255, b: 255, alpha: 0 };

export async function processLogo(input: Buffer): Promise<ProcessedLogo> {
  const meta = await sharp(input, { failOn: "none" })
    .metadata()
    .catch(() => null);
  if (!meta || !meta.width || !meta.height || !meta.format) {
    throw new Error("That file isn't a readable image. Please upload the logo as PNG, JPG, WEBP or SVG.");
  }
  const background = meta.hasAlpha ? TRANSPARENT : WHITE;
  let trimmed: Buffer;
  try {
    trimmed = await sharp(input, { failOn: "none" }).trim({ threshold: 18 }).png().toBuffer();
  } catch {
    trimmed = await sharp(input, { failOn: "none" }).png().toBuffer();
  }
  const tMeta = await sharp(trimmed).metadata();
  const pad = Math.max(2, Math.round(Math.max(tMeta.width ?? meta.width, tMeta.height ?? meta.height) * 0.015));
  const padded = await sharp(trimmed).extend({ top: pad, bottom: pad, left: pad, right: pad, background }).png().toBuffer();
  const header = await sharp(padded).resize({ height: 240, withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer({ resolveWithObject: true });
  const square = (size: number, margin: number) =>
    sharp(trimmed)
      .resize(size - margin * 2, size - margin * 2, { fit: "contain", background: WHITE })
      .extend({ top: margin, bottom: margin, left: margin, right: margin, background: WHITE })
      .flatten({ background: "#ffffff" })
      .png({ compressionLevel: 9 })
      .toBuffer();
  const [faviconPng, applePng] = await Promise.all([square(256, 8), square(180, 10)]);
  return {
    mimeType: FORMAT_MIME[meta.format] ?? "application/octet-stream",
    width: meta.width,
    height: meta.height,
    headerPng: header.data,
    headerWidth: header.info.width,
    headerHeight: header.info.height,
    faviconPng,
    applePng,
  };
}

export async function saveLogo(original: Buffer, originalName: string): Promise<ProcessedLogo> {
  if (original.length > MAX_LOGO_BYTES) throw new Error("The logo file is larger than 8 MB.");
  const processed = await processLogo(original);
  await ensureDb();
  const values = {
    originalName: originalName.slice(0, 200) || "awnpay-logo",
    mimeType: processed.mimeType,
    original,
    headerPng: processed.headerPng,
    faviconPng: processed.faviconPng,
    applePng: processed.applePng,
    width: processed.width,
    height: processed.height,
    headerWidth: processed.headerWidth,
    headerHeight: processed.headerHeight,
    updatedAt: new Date(),
  };
  await db.insert(brandAssets).values({ key: LOGO_KEY, ...values }).onConflictDoUpdate({ target: brandAssets.key, set: values });
  return processed;
}

export async function deleteLogo() {
  await ensureDb();
  await db.delete(brandAssets).where(eq(brandAssets.key, LOGO_KEY));
}

/* ----------------------- static file fallback ----------------------- */

const STATIC_CANDIDATES = ["awnpay-logo-final.png", "awnpay-logo.png", "awnpay-logo.jpg", "awnpay-logo.webp"];
type StaticLogo = { key: string; info: LogoInfo; original: Buffer; processed: ProcessedLogo };
const globalForLogo = globalThis as typeof globalThis & {
  __awnpayStaticLogo?: StaticLogo | null;
  __awnpayBuiltinLogo?: Promise<Record<"logo" | "favicon" | "apple-icon", Buffer>>;
};

async function loadStaticLogo(): Promise<StaticLogo | null> {
  for (const name of STATIC_CANDIDATES) {
    const filePath = path.join(process.cwd(), "public", "brand", name);
    let stat;
    try {
      stat = await fs.stat(filePath);
    } catch {
      continue;
    }
    const key = `${filePath}:${stat.mtimeMs}`;
    const cached = globalForLogo.__awnpayStaticLogo;
    if (cached && cached.key === key) return cached;
    try {
      const original = await fs.readFile(filePath);
      const processed = await processLogo(original);
      const entry: StaticLogo = {
        key,
        original,
        processed,
        info: {
          version: Math.round(stat.mtimeMs).toString(36),
          source: "file",
          originalName: name,
          mimeType: processed.mimeType,
          width: processed.width,
          height: processed.height,
          headerWidth: processed.headerWidth,
          headerHeight: processed.headerHeight,
          updatedAt: stat.mtime,
        },
      };
      globalForLogo.__awnpayStaticLogo = entry;
      return entry;
    } catch (error) {
      console.error(`[brand] could not read ${filePath}`, error);
    }
  }
  return null;
}

/* ------------------------- built-in logo ------------------------- */

/** Square artboard centred on the logo, used for favicon / touch icon. */
const SQUARE_VIEWBOX = "90 -217.5 1740 1740";

function builtinPngs() {
  if (!globalForLogo.__awnpayBuiltinLogo) {
    globalForLogo.__awnpayBuiltinLogo = (async () => {
      const wide = Buffer.from(logoSvgMarkup());
      const square = Buffer.from(logoSvgMarkup({ viewBox: SQUARE_VIEWBOX, background: "#ffffff" }));
      const [logo, favicon, apple] = await Promise.all([
        sharp(wide).resize({ height: 240 }).png().toBuffer(),
        sharp(square).resize(256, 256).png().toBuffer(),
        sharp(square).resize(180, 180).png().toBuffer(),
      ]);
      return { logo, favicon, "apple-icon": apple };
    })().catch((error) => {
      globalForLogo.__awnpayBuiltinLogo = undefined;
      throw error;
    });
  }
  return globalForLogo.__awnpayBuiltinLogo;
}

/* ----------------------------- lookups ----------------------------- */

/** Uploaded / static logo info, or null when the built-in logo is used. Memoised per request. */
export const getLogoInfo = cache(async (): Promise<LogoInfo | null> => {
  try {
    await ensureDb();
    const [row] = await db
      .select({
        originalName: brandAssets.originalName,
        mimeType: brandAssets.mimeType,
        width: brandAssets.width,
        height: brandAssets.height,
        headerWidth: brandAssets.headerWidth,
        headerHeight: brandAssets.headerHeight,
        updatedAt: brandAssets.updatedAt,
      })
      .from(brandAssets)
      .where(eq(brandAssets.key, LOGO_KEY))
      .limit(1);
    if (row) return { ...row, source: "upload", version: row.updatedAt.getTime().toString(36) };
  } catch (error) {
    console.error("[brand] logo lookup failed", error);
  }
  const file = await loadStaticLogo();
  return file ? file.info : null;
});

export async function getLogoVariant(variant: LogoVariant): Promise<{ body: Buffer; contentType: string }> {
  try {
    await ensureDb();
    if (variant === "original") {
      const [row] = await db.select({ data: brandAssets.original, mimeType: brandAssets.mimeType }).from(brandAssets).where(eq(brandAssets.key, LOGO_KEY)).limit(1);
      if (row) return { body: row.data, contentType: row.mimeType };
    } else {
      const column = variant === "logo" ? brandAssets.headerPng : variant === "favicon" ? brandAssets.faviconPng : brandAssets.applePng;
      const [row] = await db.select({ data: column, original: brandAssets.original, mimeType: brandAssets.mimeType }).from(brandAssets).where(eq(brandAssets.key, LOGO_KEY)).limit(1);
      if (row) return row.data ? { body: row.data, contentType: "image/png" } : { body: row.original, contentType: row.mimeType };
    }
  } catch (error) {
    console.error("[brand] logo fetch failed", error);
  }

  const file = await loadStaticLogo();
  if (file) {
    if (variant === "original") return { body: file.original, contentType: file.processed.mimeType };
    if (variant === "logo") return { body: file.processed.headerPng, contentType: "image/png" };
    return { body: variant === "favicon" ? file.processed.faviconPng : file.processed.applePng, contentType: "image/png" };
  }

  if (variant === "original") return { body: Buffer.from(logoSvgMarkup()), contentType: "image/svg+xml" };
  const builtin = await builtinPngs();
  return { body: builtin[variant], contentType: "image/png" };
}
