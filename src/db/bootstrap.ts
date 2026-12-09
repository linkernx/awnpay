import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { INIT_SQL } from "@/db/init-sql";
import { appMeta, products, stores, users } from "@/db/schema";
import { FABRILIFE_AFFILIATE_PARAM, FABRILIFE_PRODUCTS, SEED_STORES } from "@/db/seed-data";
import { OWNER_ADMIN_EMAIL, OWNER_ADMIN_NAME } from "@/lib/config";
import { hashPassword } from "@/lib/password";

const SCHEMA_VERSION = "4";
const globalForBootstrap = globalThis as typeof globalThis & { __awnpayBootstrapV4?: Promise<void> };

/**
 * Idempotently migrates/creates the schema and seeds required data. Memoised per process,
 * so it is cheap to await from anywhere that touches the database.
 */
export function ensureDb(): Promise<void> {
  if (!globalForBootstrap.__awnpayBootstrapV4) {
    globalForBootstrap.__awnpayBootstrapV4 = runBootstrap().catch((error) => {
      globalForBootstrap.__awnpayBootstrapV4 = undefined;
      throw error;
    });
  }
  return globalForBootstrap.__awnpayBootstrapV4;
}

/** Detects the previous (v1) layout: demo catalogue, claims and referral columns. */
const LEGACY_CHECK = `select (
  to_regclass('public.cashback_transactions') is not null
  or to_regclass('public.offers') is not null
  or exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'stores' and column_name = 'category')
) as legacy`;

/** v1 tables replaced by products / order proofs / wallet ledger. Users and sessions are kept. */
const DROP_LEGACY = `DROP TABLE IF EXISTS "offers", "clicks", "cashback_transactions", "withdrawals", "settings", "stores" CASCADE`;

/** Brings an existing users table to the current shape (safe to run repeatedly). */
const UPGRADE_USERS = `DO $$ BEGIN
  IF to_regclass('public.users') IS NOT NULL THEN
    ALTER TABLE "users" DROP COLUMN IF EXISTS "referral_code";
    ALTER TABLE "users" DROP COLUMN IF EXISTS "referred_by_id";
    ALTER TABLE "users" ALTER COLUMN "password_hash" DROP NOT NULL;
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "google_id" text;
    BEGIN
      ALTER TABLE "users" ADD CONSTRAINT "users_google_id_unique" UNIQUE ("google_id");
    EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL;
    END;
  END IF;
END $$`;

/** Columns added after the first v2 release (no-ops on a fresh database). */
const UPGRADE_COLUMNS = [`ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "logo_url" text`, `ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "category" text`];

async function runBootstrap() {
  const client = await pool.connect();
  try {
    await client.query("select pg_advisory_lock(727274)");
    try {
      const { rows } = await client.query<{ legacy: boolean }>(LEGACY_CHECK);
      if (rows[0]?.legacy) await client.query(DROP_LEGACY);
      await client.query(UPGRADE_USERS);
      for (const statement of INIT_SQL) await client.query(statement);
      for (const statement of UPGRADE_COLUMNS) await client.query(statement);
      await client.query(
        `insert into app_meta (key, value) values ('schema_version', $1) on conflict (key) do update set value = excluded.value`,
        [SCHEMA_VERSION],
      );
    } finally {
      await client.query("select pg_advisory_unlock(727274)");
    }
  } finally {
    client.release();
  }

  await ensureOwnerAdmin();
  await seedCatalogueOnce();
  await assignStoreLogosOnce();
  await assignCategoriesOnce();
}

/** The owner email is the one and only admin login. */
async function ensureOwnerAdmin() {
  const email = OWNER_ADMIN_EMAIL.toLowerCase();
  const [existing] = await db
    .select({ id: users.id, role: users.role, status: users.status })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!existing) {
    const password = process.env.ADMIN_PASSWORD?.trim();
    if (!password) throw new Error("ADMIN_PASSWORD is required to create the owner admin");
    await db
      .insert(users)
      .values({ name: OWNER_ADMIN_NAME, email, passwordHash: await hashPassword(password), role: "admin", status: "active" })
      .onConflictDoNothing();
  } else if (existing.role !== "admin" || existing.status !== "active") {
    await db.update(users).set({ role: "admin", status: "active" }).where(eq(users.id, existing.id));
  }

  await db.update(users).set({ role: "user" }).where(and(eq(users.role, "admin"), ne(users.email, email)));
}

/** Seeds FabriLife (exactly 20 products) and Daraz (no deals) — once. */
async function seedCatalogueOnce() {
  const [flag] = await db.select({ key: appMeta.key }).from(appMeta).where(eq(appMeta.key, "catalogue_seeded")).limit(1);
  if (flag) return;

  await db.insert(stores).values(SEED_STORES).onConflictDoNothing({ target: stores.slug });
  const [fabrilife] = await db.select({ id: stores.id }).from(stores).where(eq(stores.slug, "fabrilife")).limit(1);
  if (fabrilife) {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .where(eq(products.storeId, fabrilife.id));
    if (Number(count) === 0) {
      await db.insert(products).values(
        FABRILIFE_PRODUCTS.map((p, index) => ({
          storeId: fabrilife.id,
          title: p.title,
          imageUrl: p.imageUrl,
          productUrl: p.productUrl,
          affiliateUrl: `${p.productUrl}?${FABRILIFE_AFFILIATE_PARAM}`,
          price: p.price,
          oldPrice: p.oldPrice,
          commissionPercent: 5,
          cashback: p.cashback,
          category: p.category,
          sortOrder: index + 1,
        })),
      );
    }
  }
  await db.insert(appMeta).values({ key: "catalogue_seeded", value: new Date().toISOString() }).onConflictDoNothing();
}

/** Gives the seeded stores their real logos — once, so an admin can later change or clear them. */
async function assignStoreLogosOnce() {
  const [flag] = await db.select({ key: appMeta.key }).from(appMeta).where(eq(appMeta.key, "store_logos_v1")).limit(1);
  if (flag) return;
  for (const store of SEED_STORES) {
    if (!store.logoUrl) continue;
    await db
      .update(stores)
      .set({ logoUrl: store.logoUrl })
      .where(and(eq(stores.slug, store.slug), isNull(stores.logoUrl)));
  }
  await db.insert(appMeta).values({ key: "store_logos_v1", value: new Date().toISOString() }).onConflictDoNothing();
}

/** Gives the seeded FabriLife deals their categories — once, so an admin can change them later. */
async function assignCategoriesOnce() {
  const [flag] = await db.select({ key: appMeta.key }).from(appMeta).where(eq(appMeta.key, "product_categories_v1")).limit(1);
  if (flag) return;
  for (const p of FABRILIFE_PRODUCTS) {
    await db
      .update(products)
      .set({ category: p.category })
      .where(and(eq(products.productUrl, p.productUrl), isNull(products.category)));
  }
  await db.insert(appMeta).values({ key: "product_categories_v1", value: new Date().toISOString() }).onConflictDoNothing();
}
