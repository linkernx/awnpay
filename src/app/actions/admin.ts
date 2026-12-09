"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { orderProofs, products, sessions, stores, users, walletEntries, withdrawals } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { isCategoryId, OWNER_ADMIN_EMAIL } from "@/lib/config";
import { cashbackFor, normalizeDigits, parseWholeTaka, slugify } from "@/lib/format";
import type { FormState } from "@/lib/form-state";
import { getI18n } from "@/lib/i18n";

function field(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function idField(formData: FormData, key = "id") {
  const n = Number(field(formData, key));
  return Number.isInteger(n) && n > 0 ? n : null;
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function withAffiliateParam(productUrl: string, param: string) {
  const url = new URL(productUrl);
  const [key, ...rest] = param.split("=");
  url.searchParams.set(key, rest.join("="));
  return url.toString();
}

function refreshAll() {
  revalidatePath("/", "layout");
}

/* ------------------------------ Stores ------------------------------ */

export async function saveStoreAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const { t } = await getI18n();
  const e = t.admin.st.errors;
  const id = idField(formData);
  const name = field(formData, "name");
  const slug = slugify(field(formData, "slug") || name);
  const websiteUrl = field(formData, "websiteUrl");
  const logoUrl = field(formData, "logoUrl");
  const descriptionEn = field(formData, "descriptionEn").slice(0, 600);
  const descriptionBn = field(formData, "descriptionBn").slice(0, 600);
  const affiliateParam = field(formData, "affiliateParam").replace(/^[?&]+/, "");
  const commissionRaw = normalizeDigits(field(formData, "commissionPercent"));
  const commissionPercent = commissionRaw === "" ? null : Number(commissionRaw);
  const brandColor = field(formData, "brandColor") || "#025F38";
  const sortOrder = Number(normalizeDigits(field(formData, "sortOrder") || "0"));
  const isActive = formData.get("isActive") === "on";

  if (name.length < 2) return { error: e.name };
  if (!slug) return { error: e.slug };
  if (!isHttpUrl(websiteUrl)) return { error: e.url };
  if (logoUrl && !((logoUrl.startsWith("/") && !logoUrl.startsWith("//")) || isHttpUrl(logoUrl))) return { error: e.logo };
  if (commissionPercent !== null && (!Number.isFinite(commissionPercent) || commissionPercent < 0 || commissionPercent > 100)) return { error: e.commission };
  if (!/^#[0-9a-fA-F]{6}$/.test(brandColor)) return { error: e.color };

  const [taken] = await db
    .select({ id: stores.id })
    .from(stores)
    .where(id ? and(eq(stores.slug, slug), ne(stores.id, id)) : eq(stores.slug, slug))
    .limit(1);
  if (taken) return { error: e.slugTaken };

  const values = {
    name,
    slug,
    websiteUrl,
    descriptionEn,
    descriptionBn,
    affiliateParam: affiliateParam || null,
    logoUrl: logoUrl || null,
    commissionPercent,
    brandColor,
    sortOrder: Number.isFinite(sortOrder) ? Math.trunc(sortOrder) : 0,
    isActive,
  };
  if (id) await db.update(stores).set(values).where(eq(stores.id, id));
  else await db.insert(stores).values(values);
  refreshAll();
  return id ? { ok: true, message: t.admin.st.saved } : { ok: true, at: Date.now(), message: t.admin.st.added };
}

export async function toggleStoreAction(formData: FormData) {
  await requireAdmin();
  const id = idField(formData);
  if (id) await db.update(stores).set({ isActive: sql`not ${stores.isActive}` }).where(eq(stores.id, id));
  refreshAll();
}

export async function deleteStoreAction(formData: FormData) {
  await requireAdmin();
  const id = idField(formData);
  if (id) await db.delete(stores).where(eq(stores.id, id));
  refreshAll();
}

/* --------------------------- Earn links (deals) --------------------------- */

export async function saveDealAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const { t } = await getI18n();
  const e = t.admin.dl.errors;
  const id = idField(formData);
  const storeId = idField(formData, "storeId");
  const title = field(formData, "title");
  const productUrl = field(formData, "productUrl");
  let affiliateUrl = field(formData, "affiliateUrl");
  const imageUrl = field(formData, "imageUrl");
  const price = parseWholeTaka(field(formData, "price"));
  const oldPriceRaw = field(formData, "oldPrice");
  const oldPrice = oldPriceRaw ? parseWholeTaka(oldPriceRaw) : null;
  const commissionRaw = normalizeDigits(field(formData, "commissionPercent"));
  const cashbackRaw = field(formData, "cashback");
  const sortOrder = Number(normalizeDigits(field(formData, "sortOrder") || "0"));
  const isActive = formData.get("isActive") === "on";
  const category = field(formData, "category");

  if (!storeId) return { error: e.store };
  if (category && !isCategoryId(category)) return { error: e.category };
  const [store] = await db.select().from(stores).where(eq(stores.id, storeId)).limit(1);
  if (!store) return { error: e.store };
  if (title.length < 3) return { error: e.title };
  if (!isHttpUrl(productUrl) || !isHttpUrl(imageUrl)) return { error: e.url };
  if (!affiliateUrl) {
    if (!store.affiliateParam) return { error: e.affiliate };
    affiliateUrl = withAffiliateParam(productUrl, store.affiliateParam);
  } else if (!isHttpUrl(affiliateUrl)) {
    return { error: e.url };
  }
  if (price === null || price <= 0) return { error: e.price };
  if (oldPriceRaw && (oldPrice === null || oldPrice <= price)) return { error: e.oldPrice };
  const commissionPercent = commissionRaw ? Number(commissionRaw) : store.commissionPercent;
  if (commissionPercent === null || !Number.isFinite(commissionPercent) || commissionPercent < 0 || commissionPercent > 100) {
    return { error: e.commission };
  }
  const cashback = cashbackRaw ? parseWholeTaka(cashbackRaw) : cashbackFor(price, commissionPercent);
  if (cashback === null || cashback < 0 || cashback >= price) return { error: e.cashback };

  const values = {
    storeId,
    title,
    productUrl,
    affiliateUrl,
    imageUrl,
    price,
    oldPrice,
    commissionPercent,
    cashback,
    category: category || null,
    sortOrder: Number.isFinite(sortOrder) ? Math.trunc(sortOrder) : 0,
    isActive,
    updatedAt: new Date(),
  };
  if (id) await db.update(products).set(values).where(eq(products.id, id));
  else await db.insert(products).values(values);
  refreshAll();
  return id ? { ok: true, message: t.admin.dl.saved } : { ok: true, at: Date.now(), message: t.admin.dl.added };
}

export async function toggleDealAction(formData: FormData) {
  await requireAdmin();
  const id = idField(formData);
  if (id) await db.update(products).set({ isActive: sql`not ${products.isActive}`, updatedAt: new Date() }).where(eq(products.id, id));
  refreshAll();
}

export async function deleteDealAction(formData: FormData) {
  await requireAdmin();
  const id = idField(formData);
  if (id) await db.delete(products).where(eq(products.id, id));
  refreshAll();
}

/* ----------------------------- Order proofs ----------------------------- */

/** Approve after delivery (not returned): marks the proof approved and credits the wallet once. */
export async function approveProofAction(formData: FormData) {
  await requireAdmin();
  const id = idField(formData);
  if (!id) return;
  const override = field(formData, "amount");
  const amountOverride = override ? parseWholeTaka(override) : null;
  const adminNote = field(formData, "adminNote").slice(0, 500);

  await db.transaction(async (tx) => {
    const [proof] = await tx
      .update(orderProofs)
      .set({ status: "approved", adminNote: adminNote || null, reviewedAt: new Date() })
      .where(and(eq(orderProofs.id, id), eq(orderProofs.status, "pending")))
      .returning({ id: orderProofs.id, userId: orderProofs.userId, cashback: orderProofs.cashback });
    if (!proof) return;
    const amount = amountOverride !== null && amountOverride >= 0 ? amountOverride : proof.cashback;
    if (amount !== proof.cashback) await tx.update(orderProofs).set({ cashback: amount }).where(eq(orderProofs.id, proof.id));
    if (amount > 0) await tx.insert(walletEntries).values({ userId: proof.userId, type: "cashback", amount, proofId: proof.id });
  });
  refreshAll();
}

export async function rejectProofAction(formData: FormData) {
  await requireAdmin();
  const { t } = await getI18n();
  const id = idField(formData);
  if (!id) return;
  const adminNote = field(formData, "adminNote").slice(0, 500);
  await db
    .update(orderProofs)
    .set({ status: "rejected", adminNote: adminNote || t.admin.pr.defaultReject, reviewedAt: new Date() })
    .where(and(eq(orderProofs.id, id), eq(orderProofs.status, "pending")));
  refreshAll();
}

/* ------------------------------ Withdrawals ------------------------------ */

export async function markWithdrawalPaidAction(formData: FormData) {
  await requireAdmin();
  const id = idField(formData);
  if (!id) return;
  await db
    .update(withdrawals)
    .set({
      status: "paid",
      reference: field(formData, "reference").slice(0, 80) || null,
      adminNote: field(formData, "adminNote").slice(0, 500) || null,
      processedAt: new Date(),
    })
    .where(and(eq(withdrawals.id, id), eq(withdrawals.status, "pending")));
  refreshAll();
}

export async function rejectWithdrawalAction(formData: FormData) {
  await requireAdmin();
  const { t } = await getI18n();
  const id = idField(formData);
  if (!id) return;
  await db
    .update(withdrawals)
    .set({ status: "rejected", adminNote: field(formData, "adminNote").slice(0, 500) || t.admin.wd.defaultReject, processedAt: new Date() })
    .where(and(eq(withdrawals.id, id), eq(withdrawals.status, "pending")));
  refreshAll();
}

/* ----------------------------- Users & wallets ----------------------------- */

export async function setUserStatusAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = idField(formData);
  const status = field(formData, "status") === "suspended" ? "suspended" : "active";
  if (!id || id === admin.id) return;
  const [target] = await db.select({ email: users.email }).from(users).where(eq(users.id, id)).limit(1);
  if (!target || target.email === OWNER_ADMIN_EMAIL) return;
  await db.update(users).set({ status }).where(eq(users.id, id));
  if (status === "suspended") await db.delete(sessions).where(eq(sessions.userId, id));
  refreshAll();
}

export async function adjustWalletAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const { t, f } = await getI18n();
  const e = t.admin.wl.errors;
  const userId = idField(formData, "userId");
  const amount = parseWholeTaka(field(formData, "amount"), { allowNegative: true });
  const note = field(formData, "note").slice(0, 300);
  if (!userId) return { error: e.user };
  const [member] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
  if (!member) return { error: e.user };
  if (amount === null || amount === 0) return { error: e.amount };
  if (note.length < 3) return { error: e.reason };
  await db.insert(walletEntries).values({ userId, type: "adjustment", amount, note });
  refreshAll();
  return { ok: true, at: Date.now(), message: t.admin.wl.applied(f.taka(amount)) };
}
