import { and, asc, desc, eq, ilike, inArray, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { ensureDb } from "@/db/bootstrap";
import {
  clicks,
  emailOutbox,
  orderProofs,
  products,
  stores,
  users,
  walletEntries,
  withdrawals,
  type ProofStatus,
  type WithdrawalStatus,
} from "@/db/schema";
import { CATEGORIES, isCategoryId, type CategoryId, type DealSort } from "@/lib/config";
import { DICTS } from "@/lib/dictionary";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

type DbLike = Pick<typeof db, "select">;

/*
 * Important: in single-table selects Drizzle renders columns *unqualified* inside sql`` fields
 * ("id" instead of "stores"."id"). A correlated sub-select such as
 *   sql`(select count(*) from products p where p.store_id = ${stores.id})`
 * then binds "id" to products.id and returns wrong numbers (this caused "1 deals" on every store).
 * Per-row totals below therefore come from separate GROUP BY queries merged in code.
 */

/* ------------------------------ Catalogue ------------------------------ */

export async function listStores(opts: { includeInactive?: boolean } = {}) {
  await ensureDb();
  const [rows, counts] = await Promise.all([
    db
      .select()
      .from(stores)
      .where(opts.includeInactive ? undefined : eq(stores.isActive, true))
      .orderBy(asc(stores.sortOrder), asc(stores.name)),
    db
      .select({
        storeId: products.storeId,
        total: sql<number>`count(*)::int`,
        active: sql<number>`(count(*) filter (where ${products.isActive}))::int`,
      })
      .from(products)
      .groupBy(products.storeId),
  ]);
  const byStore = new Map(counts.map((c) => [c.storeId, c]));
  return rows.map((store) => ({
    ...store,
    /** Deals members can see (active earn links). */
    dealCount: Number(byStore.get(store.id)?.active ?? 0),
    /** All earn links, including inactive ones (admin). */
    linkCount: Number(byStore.get(store.id)?.total ?? 0),
  }));
}
export type StoreRow = Awaited<ReturnType<typeof listStores>>[number];

export async function getStoreBySlug(slug: string) {
  await ensureDb();
  const [store] = await db.select().from(stores).where(eq(stores.slug, slug)).limit(1);
  return store ?? null;
}

const productFields = {
  id: products.id,
  storeId: products.storeId,
  title: products.title,
  imageUrl: products.imageUrl,
  productUrl: products.productUrl,
  affiliateUrl: products.affiliateUrl,
  price: products.price,
  oldPrice: products.oldPrice,
  commissionPercent: products.commissionPercent,
  cashback: products.cashback,
  category: products.category,
  isActive: products.isActive,
  sortOrder: products.sortOrder,
  storeName: stores.name,
  storeSlug: stores.slug,
  storeColor: stores.brandColor,
};

const WORD_SPLIT = /[^a-z0-9\u0980-\u09ff]+/;

/** Words of a label, hyphenated words both split and joined ("T-Shirts" → t, shirts, tshirts). */
function wordsOf(label: string): string[] {
  const lower = label.toLocaleLowerCase();
  return [...lower.replace(/-/g, " ").split(WORD_SPLIT), ...lower.replace(/-/g, "").split(WORD_SPLIT)].filter(Boolean);
}

const CATEGORY_WORDS = CATEGORIES.map((id) => ({ id, words: [...wordsOf(DICTS.en.cat[id]), ...wordsOf(DICTS.bn.cat[id])] }));

/** Categories with an English or Bangla name word starting with the token, so "হুডি" also finds hoodies. */
function categoriesMatching(token: string): CategoryId[] {
  if (token.length < 2) return [];
  return CATEGORY_WORDS.filter((c) => c.words.some((w) => w.startsWith(token))).map((c) => c.id);
}

/** Search tokens: lower-case Latin / Bangla words, hyphens joined ("T-shirt" → "tshirt"). Max 6. */
function searchTokens(q: string): string[] {
  return q.toLocaleLowerCase().replace(/-/g, "").split(WORD_SPLIT).filter(Boolean).slice(0, 6);
}

/** Column as " w1 w2 … w1w2…" for word-prefix matching ("Premium T-shirt" → " premium t shirt premium tshirt"). */
function searchText(column: AnyPgColumn) {
  return sql`(' ' || regexp_replace(regexp_replace(lower(${column}), '[^a-z0-9-]+', ' ', 'g'), '-', ' ', 'g') || ' ' || regexp_replace(regexp_replace(lower(${column}), '[^a-z0-9-]+', ' ', 'g'), '-', '', 'g'))`;
}

export type DealQuery = {
  storeId?: number;
  includeInactive?: boolean;
  limit?: number;
  /** Free-text search over deal title, store name and category names (EN + বাংলা). */
  q?: string;
  category?: CategoryId;
  /** Only deals priced strictly below this (whole Taka). */
  maxPrice?: number;
  /** Only deals with a regular price higher than the deal price. */
  discountedOnly?: boolean;
  sort?: DealSort;
};

/** Joined query → Drizzle qualifies every column, so the raw SQL fragments below are safe. */
export async function listProducts(opts: DealQuery = {}) {
  await ensureDb();
  const conds: (SQL | undefined)[] = [];
  if (!opts.includeInactive) {
    conds.push(eq(products.isActive, true));
    conds.push(eq(stores.isActive, true));
  }
  if (opts.storeId) conds.push(eq(products.storeId, opts.storeId));
  if (opts.category) {
    conds.push(opts.category === "other" ? or(eq(products.category, "other"), isNull(products.category)) : eq(products.category, opts.category));
  }
  if (opts.maxPrice) conds.push(lt(products.price, opts.maxPrice));
  if (opts.discountedOnly) conds.push(sql`${products.oldPrice} > ${products.price}`);
  if (opts.q?.trim()) {
    // Every word must match the start of a word in the title or store name, or a category name (EN/বাংলা).
    const tokens = searchTokens(opts.q);
    if (!tokens.length) conds.push(sql`false`);
    for (const token of tokens) {
      const latin = /^[a-z0-9]+$/.test(token);
      const cats = categoriesMatching(token);
      conds.push(
        or(
          latin ? sql`${searchText(products.title)} like ${`% ${token}%`}` : undefined,
          latin ? sql`${searchText(stores.name)} like ${`% ${token}%`}` : undefined,
          cats.length ? inArray(products.category, cats) : undefined,
        ) ?? sql`false`,
      );
    }
  }
  const discount = sql`case when ${products.oldPrice} > ${products.price} then (${products.oldPrice} - ${products.price})::float / ${products.oldPrice} else 0 end`;
  const tail = [asc(stores.sortOrder), asc(products.sortOrder), asc(products.id)];
  const orderings: Record<DealSort, SQL[]> = {
    recommended: tail,
    discount: [desc(discount), ...tail],
    cashback: [desc(products.cashback), ...tail],
    "price-asc": [asc(products.price), ...tail],
    "price-desc": [desc(products.price), ...tail],
  };
  return db
    .select(productFields)
    .from(products)
    .innerJoin(stores, eq(products.storeId, stores.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(...orderings[opts.sort ?? "recommended"])
    .limit(opts.limit ?? 500);
}
export type ProductRow = Awaited<ReturnType<typeof listProducts>>[number];

export type CategoryCount = { id: CategoryId; count: number; sampleId: number };

/** Active deals per category plus one real product photo per category, in CATEGORIES order. */
export async function listCategoryCounts(opts: { storeId?: number } = {}): Promise<CategoryCount[]> {
  await ensureDb();
  const conds: SQL[] = [eq(products.isActive, true), eq(stores.isActive, true)];
  if (opts.storeId) conds.push(eq(products.storeId, opts.storeId));
  const rows = await db
    .select({
      category: products.category,
      count: sql<number>`count(*)::int`,
      sampleId: sql<number>`(array_agg(${products.id} order by ${stores.sortOrder}, ${products.sortOrder}, ${products.id}))[1]`,
    })
    .from(products)
    .innerJoin(stores, eq(products.storeId, stores.id))
    .where(and(...conds))
    .groupBy(products.category);
  const merged = new Map<CategoryId, CategoryCount>();
  for (const row of rows) {
    const id: CategoryId = isCategoryId(row.category) ? row.category : "other";
    const previous = merged.get(id);
    merged.set(id, previous ? { ...previous, count: previous.count + Number(row.count) } : { id, count: Number(row.count), sampleId: Number(row.sampleId) });
  }
  return CATEGORIES.flatMap((id) => {
    const entry = merged.get(id);
    return entry ? [entry] : [];
  });
}

export async function productClickCounts() {
  const rows = await db
    .select({ productId: clicks.productId, count: sql<number>`count(*)::int` })
    .from(clicks)
    .groupBy(clicks.productId);
  return new Map(rows.map((r) => [r.productId ?? 0, Number(r.count)]));
}

/* -------------------------------- Wallet -------------------------------- */

export type Wallet = { available: number; pending: number; earned: number; withdrawn: number; inProcess: number };

/** Whole Taka. available = credits − (paid + pending withdrawals). */
export async function getWallet(userId: number, executor: DbLike = db): Promise<Wallet> {
  const [entries] = await executor
    .select({
      total: sql<number>`coalesce(sum(${walletEntries.amount}), 0)::int`,
      earned: sql<number>`coalesce(sum(${walletEntries.amount}) filter (where ${walletEntries.type} = 'cashback'), 0)::int`,
    })
    .from(walletEntries)
    .where(eq(walletEntries.userId, userId));
  const [proofs] = await executor
    .select({ pending: sql<number>`coalesce(sum(${orderProofs.cashback}) filter (where ${orderProofs.status} = 'pending'), 0)::int` })
    .from(orderProofs)
    .where(eq(orderProofs.userId, userId));
  const [wd] = await executor
    .select({
      paid: sql<number>`coalesce(sum(${withdrawals.amount}) filter (where ${withdrawals.status} = 'paid'), 0)::int`,
      inProcess: sql<number>`coalesce(sum(${withdrawals.amount}) filter (where ${withdrawals.status} = 'pending'), 0)::int`,
    })
    .from(withdrawals)
    .where(eq(withdrawals.userId, userId));
  const total = Number(entries?.total ?? 0);
  const paid = Number(wd?.paid ?? 0);
  const inProcess = Number(wd?.inProcess ?? 0);
  return { available: total - paid - inProcess, pending: Number(proofs?.pending ?? 0), earned: Number(entries?.earned ?? 0), withdrawn: paid, inProcess };
}

export type ActivityItem = {
  key: string;
  kind: "cashback" | "adjustment" | "withdrawal";
  amount: number;
  title: string | null;
  note: string | null;
  status: string;
  method: string | null;
  createdAt: Date;
};

export async function listWalletActivity(userId: number, limit = 30): Promise<ActivityItem[]> {
  const [entries, payouts] = await Promise.all([
    db
      .select({
        id: walletEntries.id,
        type: walletEntries.type,
        amount: walletEntries.amount,
        note: walletEntries.note,
        createdAt: walletEntries.createdAt,
        productTitle: orderProofs.productTitle,
      })
      .from(walletEntries)
      .leftJoin(orderProofs, eq(walletEntries.proofId, orderProofs.id))
      .where(eq(walletEntries.userId, userId))
      .orderBy(desc(walletEntries.createdAt))
      .limit(limit),
    db.select().from(withdrawals).where(eq(withdrawals.userId, userId)).orderBy(desc(withdrawals.createdAt)).limit(limit),
  ]);
  const items: ActivityItem[] = [
    ...entries.map((e) => ({
      key: `e${e.id}`,
      kind: e.type,
      amount: e.amount,
      title: e.productTitle,
      note: e.note,
      status: "approved",
      method: null,
      createdAt: e.createdAt,
    })),
    ...payouts.map((w) => ({
      key: `w${w.id}`,
      kind: "withdrawal" as const,
      amount: -w.amount,
      title: null,
      note: w.adminNote,
      status: w.status,
      method: w.method,
      createdAt: w.createdAt,
    })),
  ];
  return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit);
}

const proofListFields = {
  id: orderProofs.id,
  userId: orderProofs.userId,
  productId: orderProofs.productId,
  storeName: orderProofs.storeName,
  productTitle: orderProofs.productTitle,
  quantity: orderProofs.quantity,
  orderId: orderProofs.orderId,
  cashback: orderProofs.cashback,
  status: orderProofs.status,
  note: orderProofs.note,
  adminNote: orderProofs.adminNote,
  createdAt: orderProofs.createdAt,
  reviewedAt: orderProofs.reviewedAt,
};

export async function listUserProofs(userId: number) {
  return db.select(proofListFields).from(orderProofs).where(eq(orderProofs.userId, userId)).orderBy(desc(orderProofs.createdAt)).limit(100);
}

export async function listUserWithdrawals(userId: number) {
  return db.select().from(withdrawals).where(eq(withdrawals.userId, userId)).orderBy(desc(withdrawals.createdAt)).limit(100);
}

export async function listUserClicks(userId: number, limit = 6) {
  return db
    .select({ id: clicks.id, createdAt: clicks.createdAt, productTitle: products.title, storeName: stores.name, storeColor: stores.brandColor })
    .from(clicks)
    .innerJoin(stores, eq(clicks.storeId, stores.id))
    .leftJoin(products, eq(clicks.productId, products.id))
    .where(eq(clicks.userId, userId))
    .orderBy(desc(clicks.createdAt))
    .limit(limit);
}

/* -------------------------------- Admin -------------------------------- */

export async function getAdminStats() {
  const [[members], [proofs], [payouts], [credits], [deals], [recentClicks]] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        week: sql<number>`(count(*) filter (where ${users.createdAt} > now() - interval '7 days'))::int`,
      })
      .from(users)
      .where(eq(users.role, "user")),
    db
      .select({
        pending: sql<number>`(count(*) filter (where ${orderProofs.status} = 'pending'))::int`,
        pendingAmount: sql<number>`coalesce(sum(${orderProofs.cashback}) filter (where ${orderProofs.status} = 'pending'), 0)::int`,
      })
      .from(orderProofs),
    db
      .select({
        pending: sql<number>`(count(*) filter (where ${withdrawals.status} = 'pending'))::int`,
        pendingAmount: sql<number>`coalesce(sum(${withdrawals.amount}) filter (where ${withdrawals.status} = 'pending'), 0)::int`,
        paid: sql<number>`coalesce(sum(${withdrawals.amount}) filter (where ${withdrawals.status} = 'paid'), 0)::int`,
      })
      .from(withdrawals),
    db
      .select({ cashback: sql<number>`coalesce(sum(${walletEntries.amount}) filter (where ${walletEntries.type} = 'cashback'), 0)::int` })
      .from(walletEntries),
    db.select({ active: sql<number>`(count(*) filter (where ${products.isActive}))::int` }).from(products),
    db.select({ week: sql<number>`(count(*) filter (where ${clicks.createdAt} > now() - interval '7 days'))::int` }).from(clicks),
  ]);
  return {
    members: Number(members?.total ?? 0),
    newMembers: Number(members?.week ?? 0),
    pendingProofs: Number(proofs?.pending ?? 0),
    pendingProofsAmount: Number(proofs?.pendingAmount ?? 0),
    pendingWithdrawals: Number(payouts?.pending ?? 0),
    pendingWithdrawalsAmount: Number(payouts?.pendingAmount ?? 0),
    paidOut: Number(payouts?.paid ?? 0),
    cashbackCredited: Number(credits?.cashback ?? 0),
    activeDeals: Number(deals?.active ?? 0),
    clicksThisWeek: Number(recentClicks?.week ?? 0),
  };
}

/** Joined query → Drizzle qualifies columns, so the correlated sub-select is safe here. */
export async function listProofsAdmin(opts: { status?: ProofStatus; limit?: number } = {}) {
  return db
    .select({
      ...proofListFields,
      userName: users.name,
      userEmail: users.email,
      clickedBefore: sql<boolean>`exists (select 1 from clicks c where c.user_id = ${orderProofs.userId} and c.product_id = ${orderProofs.productId} and c.created_at <= ${orderProofs.createdAt})`,
    })
    .from(orderProofs)
    .innerJoin(users, eq(orderProofs.userId, users.id))
    .where(opts.status ? eq(orderProofs.status, opts.status) : undefined)
    .orderBy(opts.status === "pending" ? asc(orderProofs.createdAt) : desc(orderProofs.createdAt))
    .limit(opts.limit ?? 100);
}

/** Joined query → Drizzle qualifies columns, so the correlated sub-selects are safe here. */
export async function listWithdrawalsAdmin(opts: { status?: WithdrawalStatus; limit?: number } = {}) {
  return db
    .select({
      id: withdrawals.id,
      amount: withdrawals.amount,
      method: withdrawals.method,
      accountNumber: withdrawals.accountNumber,
      status: withdrawals.status,
      reference: withdrawals.reference,
      adminNote: withdrawals.adminNote,
      createdAt: withdrawals.createdAt,
      processedAt: withdrawals.processedAt,
      userName: users.name,
      userEmail: users.email,
      userPhone: users.phone,
      balanceAfter: sql<number>`(
        coalesce((select sum(e.amount) from wallet_entries e where e.user_id = ${withdrawals.userId}), 0)
        - coalesce((select sum(w2.amount) from withdrawals w2 where w2.user_id = ${withdrawals.userId} and w2.status in ('pending', 'paid')), 0)
      )::int`,
    })
    .from(withdrawals)
    .innerJoin(users, eq(withdrawals.userId, users.id))
    .where(opts.status ? eq(withdrawals.status, opts.status) : undefined)
    .orderBy(opts.status === "pending" ? asc(withdrawals.createdAt) : desc(withdrawals.createdAt))
    .limit(opts.limit ?? 100);
}

export async function listUsersAdmin(q?: string) {
  const [rows, proofCounts] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        status: users.status,
        googleLinked: sql<boolean>`${users.googleId} is not null`,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(q ? or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`), ilike(users.phone, `%${q}%`)) : undefined)
      .orderBy(desc(users.createdAt))
      .limit(200),
    db
      .select({ userId: orderProofs.userId, count: sql<number>`count(*)::int` })
      .from(orderProofs)
      .groupBy(orderProofs.userId),
  ]);
  const byUser = new Map(proofCounts.map((r) => [r.userId, Number(r.count)]));
  return rows.map((r) => ({ ...r, googleLinked: Boolean(r.googleLinked), proofs: byUser.get(r.id) ?? 0 }));
}

export async function listWalletsAdmin() {
  const [members, entryTotals, proofTotals, payoutTotals] = await Promise.all([
    db.select({ id: users.id, name: users.name, email: users.email }).from(users).orderBy(desc(users.createdAt)).limit(200),
    db
      .select({
        userId: walletEntries.userId,
        credits: sql<number>`coalesce(sum(${walletEntries.amount}), 0)::int`,
        earned: sql<number>`coalesce(sum(${walletEntries.amount}) filter (where ${walletEntries.type} = 'cashback'), 0)::int`,
      })
      .from(walletEntries)
      .groupBy(walletEntries.userId),
    db
      .select({
        userId: orderProofs.userId,
        pending: sql<number>`coalesce(sum(${orderProofs.cashback}) filter (where ${orderProofs.status} = 'pending'), 0)::int`,
      })
      .from(orderProofs)
      .groupBy(orderProofs.userId),
    db
      .select({
        userId: withdrawals.userId,
        withdrawn: sql<number>`coalesce(sum(${withdrawals.amount}) filter (where ${withdrawals.status} = 'paid'), 0)::int`,
        reserved: sql<number>`coalesce(sum(${withdrawals.amount}) filter (where ${withdrawals.status} in ('pending', 'paid')), 0)::int`,
      })
      .from(withdrawals)
      .groupBy(withdrawals.userId),
  ]);
  const entries = new Map(entryTotals.map((r) => [r.userId, r]));
  const proofs = new Map(proofTotals.map((r) => [r.userId, r]));
  const payouts = new Map(payoutTotals.map((r) => [r.userId, r]));
  return members.map((m) => ({
    ...m,
    credits: Number(entries.get(m.id)?.credits ?? 0),
    earned: Number(entries.get(m.id)?.earned ?? 0),
    pending: Number(proofs.get(m.id)?.pending ?? 0),
    withdrawn: Number(payouts.get(m.id)?.withdrawn ?? 0),
    reserved: Number(payouts.get(m.id)?.reserved ?? 0),
  }));
}

export async function listLedger(limit = 50) {
  return db
    .select({
      id: walletEntries.id,
      type: walletEntries.type,
      amount: walletEntries.amount,
      note: walletEntries.note,
      createdAt: walletEntries.createdAt,
      userName: users.name,
      userEmail: users.email,
      productTitle: orderProofs.productTitle,
    })
    .from(walletEntries)
    .innerJoin(users, eq(walletEntries.userId, users.id))
    .leftJoin(orderProofs, eq(walletEntries.proofId, orderProofs.id))
    .orderBy(desc(walletEntries.createdAt))
    .limit(limit);
}

export async function listEmails(limit = 100) {
  return db.select().from(emailOutbox).orderBy(desc(emailOutbox.createdAt)).limit(limit);
}
