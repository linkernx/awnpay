/**
 * Owner / admin login. This is the ONLY account with admin access — on every boot the
 * app makes sure this email is an admin and demotes any other admin account.
 */
export const OWNER_ADMIN_EMAIL = "abuhuzaifisnote@gmail.com";
export const OWNER_ADMIN_NAME = "AwnPay Admin";

/**
 * No default admin password is baked in: the owner admin is created only when the
 * ADMIN_PASSWORD environment variable is set (see src/db/bootstrap.ts).
 * Change the password after logging in.
 */
export const DEFAULT_ADMIN_PASSWORD = "";

export const SESSION_COOKIE = "awn_session";
export const SESSION_DAYS = 30;

/** Bangladesh only: amounts in Taka, payouts via bKash / Nagad / Rocket. */
export const MIN_WITHDRAWAL = 500;
/** Members receive half of the affiliate commission (5% commission → 2.5% cashback). */
export const MEMBER_SHARE = 0.5;

export const PAYOUT_METHODS = [
  { id: "bkash", pattern: /^01[3-9]\d{8}$/ },
  { id: "nagad", pattern: /^01[3-9]\d{8}$/ },
  { id: "rocket", pattern: /^01[3-9]\d{8}\d?$/ },
] as const;
export type PayoutMethodId = (typeof PAYOUT_METHODS)[number]["id"];

export const RESET_CODE_MINUTES = 30;
export const RESET_MAX_ATTEMPTS = 5;
/** Minimum seconds between two reset emails to the same account. */
export const RESET_RESEND_SECONDS = 60;

export const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;
export const SCREENSHOT_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** Deal categories. The admin picks one per earn link; tiles and the category bar only show categories that have deals. */
export const CATEGORIES = ["hoodies", "tshirts", "shirts", "panjabi", "pants", "electronics", "home", "beauty", "other"] as const;
export type CategoryId = (typeof CATEGORIES)[number];
export function isCategoryId(value: string | null | undefined): value is CategoryId {
  return !!value && (CATEGORIES as readonly string[]).includes(value);
}

/** Sort orders for deal listings. */
export const DEAL_SORTS = ["recommended", "discount", "cashback", "price-asc", "price-desc"] as const;
export type DealSort = (typeof DEAL_SORTS)[number];
export function isDealSort(value: string | null | undefined): value is DealSort {
  return !!value && (DEAL_SORTS as readonly string[]).includes(value);
}

/** Homepage "Under ৳1,000" deal row. */
export const BUDGET_PRICE = 1000;
