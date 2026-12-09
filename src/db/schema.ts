import { boolean, customType, doublePrecision, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/** Raw binary column (uploaded logo file, order screenshots). */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export type UserRole = "user" | "admin";
export type UserStatus = "active" | "suspended";
export type ProofStatus = "pending" | "approved" | "rejected";
export type PayoutMethod = "bkash" | "nagad" | "rocket";
export type WithdrawalStatus = "pending" | "paid" | "rejected";
export type WalletEntryType = "cashback" | "adjustment";
export type EmailStatus = "sent" | "failed" | "not_configured";

/** Small key/value table for schema version and one-time seed flags. */
export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  /** Null for accounts created with Google sign-in until a password is set. */
  passwordHash: text("password_hash"),
  googleId: text("google_id").unique(),
  role: text("role").$type<UserRole>().notNull().default("user"),
  status: text("status").$type<UserStatus>().notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const stores = pgTable("stores", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  descriptionEn: text("description_en").notNull().default(""),
  descriptionBn: text("description_bn").notNull().default(""),
  websiteUrl: text("website_url").notNull(),
  /** Appended to product links to build affiliate links, e.g. "ref=LINKERNX10". */
  affiliateParam: text("affiliate_param"),
  /** Store logo shown on a white tile (site path like /store-logos/x.png or an https URL). */
  logoUrl: text("logo_url"),
  /** Default affiliate commission (%) for new earn links. Null when unknown. */
  commissionPercent: doublePrecision("commission_percent"),
  brandColor: text("brand_color").notNull().default("#025F38"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Deals / "earn links". All money values are whole Taka. */
export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    imageUrl: text("image_url").notNull(),
    productUrl: text("product_url").notNull(),
    affiliateUrl: text("affiliate_url").notNull(),
    price: integer("price").notNull(),
    oldPrice: integer("old_price"),
    commissionPercent: doublePrecision("commission_percent").notNull(),
    cashback: integer("cashback").notNull(),
    /** One of CATEGORIES in lib/config (null = uncategorised). */
    category: text("category"),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("products_store_idx").on(t.storeId)],
);

/** Affiliate click tracking ("Buy & earn"). */
export const clicks = pgTable(
  "clicks",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("clicks_user_idx").on(t.userId)],
);

export const orderProofs = pgTable(
  "order_proofs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    storeId: integer("store_id").references(() => stores.id, { onDelete: "set null" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    storeName: text("store_name").notNull(),
    productTitle: text("product_title").notNull(),
    quantity: integer("quantity").notNull().default(1),
    orderId: text("order_id").notNull(),
    /** Expected cashback while pending; the credited amount once approved. */
    cashback: integer("cashback").notNull(),
    status: text("status").$type<ProofStatus>().notNull().default("pending"),
    screenshot: bytea("screenshot").notNull(),
    screenshotMime: text("screenshot_mime").notNull(),
    note: text("note"),
    adminNote: text("admin_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  },
  (t) => [index("order_proofs_user_idx").on(t.userId)],
);

/** Wallet ledger: approved cashback credits and admin adjustments. */
export const walletEntries = pgTable(
  "wallet_entries",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<WalletEntryType>().notNull(),
    amount: integer("amount").notNull(),
    proofId: integer("proof_id")
      .references(() => orderProofs.id, { onDelete: "set null" })
      .unique(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("wallet_entries_user_idx").on(t.userId)],
);

export const withdrawals = pgTable(
  "withdrawals",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    method: text("method").$type<PayoutMethod>().notNull(),
    accountNumber: text("account_number").notNull(),
    status: text("status").$type<WithdrawalStatus>().notNull().default("pending"),
    reference: text("reference"),
    adminNote: text("admin_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (t) => [index("withdrawals_user_idx").on(t.userId)],
);

/** 6-digit password reset codes (hashed). Valid 30 min, one-time, void after 5 wrong attempts. */
export const passwordResets = pgTable(
  "password_resets",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    codeHash: text("code_hash").notNull(),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("password_resets_user_idx").on(t.userId)],
);

/** Every outgoing email with its delivery status. */
export const emailOutbox = pgTable("email_outbox", {
  id: serial("id").primaryKey(),
  toEmail: text("to_email").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  kind: text("kind").notNull().default("reset_code"),
  status: text("status").$type<EmailStatus>().notNull(),
  provider: text("provider"),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Optional uploaded logo file (overrides the built-in recreated logo). */
export const brandAssets = pgTable("brand_assets", {
  key: text("key").primaryKey(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  original: bytea("original").notNull(),
  headerPng: bytea("header_png"),
  faviconPng: bytea("favicon_png"),
  applePng: bytea("apple_png"),
  width: integer("width"),
  height: integer("height"),
  headerWidth: integer("header_width"),
  headerHeight: integer("header_height"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Store = typeof stores.$inferSelect;
export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
