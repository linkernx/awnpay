"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { db } from "@/db";
import { orderProofs, products, sessions, stores, users, withdrawals } from "@/db/schema";
import { currentSessionId, requireUser } from "@/lib/auth";
import { MAX_SCREENSHOT_BYTES, MIN_WITHDRAWAL, PAYOUT_METHODS, SCREENSHOT_TYPES } from "@/lib/config";
import { getWallet } from "@/lib/data";
import { normalizeDigits, parseWholeTaka } from "@/lib/format";
import type { FormState } from "@/lib/form-state";
import { getI18n } from "@/lib/i18n";
import { hashPassword, verifyPassword } from "@/lib/password";

class UserFacingError extends Error {}

function field(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** Order proof: order ID + screenshot for a deal bought through "Buy & earn". */
export async function submitProofAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/dashboard/proofs");
  const { t, f } = await getI18n();
  const productId = Number(field(formData, "productId"));
  const quantity = Number(normalizeDigits(field(formData, "quantity") || "1"));
  const orderId = normalizeDigits(field(formData, "orderId")).replace(/\s+/g, "");
  const note = field(formData, "note").slice(0, 500);
  const file = formData.get("screenshot");

  if (!Number.isInteger(productId) || productId <= 0) return { error: t.proofs.errors.product };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) return { error: t.proofs.errors.quantity };
  if (!/^[A-Za-z0-9#_/-]{4,40}$/.test(orderId)) return { error: t.proofs.errors.orderId };
  if (!file || typeof file === "string" || file.size === 0) return { error: t.proofs.errors.screenshotMissing };
  if (file.size > MAX_SCREENSHOT_BYTES) return { error: t.proofs.errors.screenshotSize };
  if (file.type && !SCREENSHOT_TYPES.includes(file.type)) return { error: t.proofs.errors.screenshotType };

  const [product] = await db
    .select({ id: products.id, title: products.title, cashback: products.cashback, storeId: stores.id, storeName: stores.name })
    .from(products)
    .innerJoin(stores, eq(products.storeId, stores.id))
    .where(and(eq(products.id, productId), eq(products.isActive, true), eq(stores.isActive, true)))
    .limit(1);
  if (!product) return { error: t.proofs.errors.unavailable };

  const [duplicate] = await db
    .select({ id: orderProofs.id })
    .from(orderProofs)
    .where(and(eq(orderProofs.storeId, product.storeId), sql`lower(${orderProofs.orderId}) = lower(${orderId})`, ne(orderProofs.status, "rejected")))
    .limit(1);
  if (duplicate) return { error: t.proofs.errors.duplicate };

  let image: Buffer;
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const meta = await sharp(input, { failOn: "none" }).metadata();
    if (!meta.format || !["png", "jpeg", "webp"].includes(meta.format)) return { error: t.proofs.errors.screenshotType };
    image = await sharp(input, { failOn: "none" })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return { error: t.proofs.errors.screenshotType };
  }

  const cashback = product.cashback * quantity;
  await db.insert(orderProofs).values({
    userId: user.id,
    storeId: product.storeId,
    productId: product.id,
    storeName: product.storeName,
    productTitle: product.title,
    quantity,
    orderId,
    cashback,
    screenshot: image,
    screenshotMime: "image/webp",
    note: note || null,
  });

  revalidatePath("/", "layout");
  return { ok: true, at: Date.now(), message: t.proofs.success(f.taka(cashback)) };
}

/** Withdrawal to bKash / Nagad / Rocket — minimum ৳500, paid after admin approval. */
export async function requestWithdrawalAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/dashboard/withdraw");
  const { t, f } = await getI18n();
  const method = PAYOUT_METHODS.find((m) => m.id === field(formData, "method"));
  const amount = parseWholeTaka(field(formData, "amount"));
  const accountNumber = normalizeDigits(field(formData, "accountNumber")).replace(/[\s-]/g, "").replace(/^\+?88/, "");

  if (!method) return { error: t.withdraw.errors.method };
  const methodLabel = t.methods[method.id];
  if (amount === null || amount <= 0) return { error: t.withdraw.errors.amount };
  if (amount < MIN_WITHDRAWAL) return { error: t.withdraw.errors.min(f.taka(MIN_WITHDRAWAL)) };
  if (!method.pattern.test(accountNumber)) return { error: t.withdraw.errors.number(methodLabel) };

  try {
    await db.transaction(async (tx) => {
      await tx.execute(sql`select id from users where id = ${user.id} for update`);
      const wallet = await getWallet(user.id, tx);
      if (amount > wallet.available) {
        throw new UserFacingError(wallet.available > 0 ? t.withdraw.errors.balance(f.taka(wallet.available)) : t.withdraw.errors.noBalance);
      }
      await tx.insert(withdrawals).values({ userId: user.id, amount, method: method.id, accountNumber });
    });
  } catch (error) {
    if (error instanceof UserFacingError) return { error: error.message };
    throw error;
  }

  revalidatePath("/", "layout");
  return { ok: true, at: Date.now(), message: t.withdraw.success(f.taka(amount), methodLabel) };
}

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/dashboard/account");
  const { t } = await getI18n();
  const name = field(formData, "name");
  const phone = normalizeDigits(field(formData, "phone")).replace(/[\s-]/g, "");
  if (name.length < 2) return { error: t.auth.errors.name };
  if (phone && !/^(\+?88)?01[3-9]\d{8}$/.test(phone)) return { error: t.auth.errors.phone };
  await db.update(users).set({ name, phone: phone || null }).where(eq(users.id, user.id));
  revalidatePath("/", "layout");
  return { ok: true, message: t.account.profileSaved };
}

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/dashboard/account");
  const { t } = await getI18n();
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const [row] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id)).limit(1);
  if (row?.passwordHash && !(await verifyPassword(current, row.passwordHash))) return { error: t.account.wrongCurrent };
  if (next.length < 8) return { error: t.auth.errors.passwordShort };
  if (next !== confirm) return { error: t.auth.errors.passwordMismatch };

  await db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, user.id));
  const sessionId = await currentSessionId();
  if (sessionId) await db.delete(sessions).where(and(eq(sessions.userId, user.id), ne(sessions.id, sessionId)));
  revalidatePath("/", "layout");
  return { ok: true, at: Date.now(), message: t.account.updated };
}
