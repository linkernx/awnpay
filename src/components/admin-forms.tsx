import type { Store } from "@/db/schema";
import { CATEGORIES } from "@/lib/config";
import type { ProductRow } from "@/lib/data";
import type { Dict } from "@/lib/dictionary";

type StoreLike = Pick<Store, "id" | "name" | "slug" | "websiteUrl" | "descriptionEn" | "descriptionBn" | "affiliateParam" | "commissionPercent" | "brandColor" | "isActive" | "sortOrder" | "logoUrl">;

export function StoreFormFields({ store, t, idPrefix }: { store?: StoreLike | null; t: Dict; idPrefix: string }) {
  const s = t.admin.st;
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {store ? <input type="hidden" name="id" value={store.id} /> : null}
      <div>
        <label className="label" htmlFor={id("name")}>{s.name}</label>
        <input id={id("name")} name="name" required defaultValue={store?.name} className="input" />
      </div>
      <div>
        <label className="label" htmlFor={id("slug")}>{s.slug}</label>
        <input id={id("slug")} name="slug" defaultValue={store?.slug} className="input" />
      </div>
      <div>
        <label className="label" htmlFor={id("website")}>{s.website}</label>
        <input id={id("website")} name="websiteUrl" type="url" required defaultValue={store?.websiteUrl} className="input" placeholder="https://" />
      </div>
      <div>
        <label className="label" htmlFor={id("param")}>{s.affiliateParam} <span className="font-normal text-slate-400">({t.common.optional})</span></label>
        <input id={id("param")} name="affiliateParam" defaultValue={store?.affiliateParam ?? ""} className="input font-mono" placeholder="ref=LINKERNX10" />
        <p className="hint">{s.affiliateParamHint}</p>
      </div>
      <div>
        <label className="label" htmlFor={id("commission")}>{s.commission} <span className="font-normal text-slate-400">({t.common.optional})</span></label>
        <input id={id("commission")} name="commissionPercent" inputMode="decimal" defaultValue={store?.commissionPercent ?? ""} className="input" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor={id("color")}>{s.color}</label>
          <input id={id("color")} name="brandColor" type="color" defaultValue={(store?.brandColor ?? "#025F38").toLowerCase()} className="h-[42px] w-full cursor-pointer rounded-xl border border-slate-300 bg-white p-1" />
        </div>
        <div>
          <label className="label" htmlFor={id("sort")}>{s.sortOrder}</label>
          <input id={id("sort")} name="sortOrder" inputMode="numeric" defaultValue={store?.sortOrder ?? 0} className="input" />
        </div>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={id("logo")}>{s.logoUrl} <span className="font-normal text-slate-400">({t.common.optional})</span></label>
        <input id={id("logo")} name="logoUrl" defaultValue={store?.logoUrl ?? ""} className="input font-mono" placeholder="/store-logos/… or https://…" />
        <p className="hint">{s.logoHint}</p>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={id("desc-en")}>{s.descEn}</label>
        <textarea id={id("desc-en")} name="descriptionEn" rows={2} defaultValue={store?.descriptionEn} className="input" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={id("desc-bn")}>{s.descBn}</label>
        <textarea id={id("desc-bn")} name="descriptionBn" rows={2} defaultValue={store?.descriptionBn} className="input" lang="bn" />
      </div>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
        <input type="checkbox" name="isActive" defaultChecked={store ? store.isActive : true} className="h-4 w-4 accent-awn-700" />
        {s.activeLabel}
      </label>
    </div>
  );
}

export function DealFormFields({ deal, stores, t, idPrefix }: { deal?: ProductRow | null; stores: { id: number; name: string }[]; t: Dict; idPrefix: string }) {
  const d = t.admin.dl;
  const id = (name: string) => `${idPrefix}-${name}`;
  const optional = <span className="font-normal text-slate-400">({t.common.optional})</span>;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {deal ? <input type="hidden" name="id" value={deal.id} /> : null}
      <div>
        <label className="label" htmlFor={id("store")}>{d.store}</label>
        <select id={id("store")} name="storeId" required defaultValue={deal?.storeId ?? ""} className="input">
          <option value="" disabled>—</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={id("title")}>{d.title}</label>
        <input id={id("title")} name="title" required defaultValue={deal?.title} className="input" />
      </div>
      <div>
        <label className="label" htmlFor={id("category")}>{d.category}</label>
        <select id={id("category")} name="category" defaultValue={deal?.category ?? ""} className="input">
          <option value="">{d.noCategory}</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{t.cat[c]}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={id("url")}>{d.productUrl}</label>
        <input id={id("url")} name="productUrl" type="url" required defaultValue={deal?.productUrl} className="input" placeholder="https://" />
      </div>
      <div>
        <label className="label" htmlFor={id("aff")}>{d.affiliateUrl} {optional}</label>
        <input id={id("aff")} name="affiliateUrl" type="url" defaultValue={deal?.affiliateUrl} className="input" placeholder="https://" />
        <p className="hint">{d.affiliateHint}</p>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={id("img")}>{d.imageUrl}</label>
        <input id={id("img")} name="imageUrl" type="url" required defaultValue={deal?.imageUrl} className="input" placeholder="https://" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor={id("price")}>{d.price}</label>
          <input id={id("price")} name="price" inputMode="numeric" required defaultValue={deal?.price} className="input" />
        </div>
        <div>
          <label className="label" htmlFor={id("old")}>{d.oldPrice}</label>
          <input id={id("old")} name="oldPrice" inputMode="numeric" defaultValue={deal?.oldPrice ?? ""} className="input" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor={id("commission")}>{d.commission}</label>
          <input id={id("commission")} name="commissionPercent" inputMode="decimal" defaultValue={deal?.commissionPercent ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor={id("cashback")}>{d.cashback}</label>
          <input id={id("cashback")} name="cashback" inputMode="numeric" defaultValue={deal?.cashback ?? ""} className="input" />
        </div>
      </div>
      <p className="hint sm:col-span-2">{d.cashbackHint}</p>
      <div>
        <label className="label" htmlFor={id("sort")}>{d.sortOrder}</label>
        <input id={id("sort")} name="sortOrder" inputMode="numeric" defaultValue={deal?.sortOrder ?? 0} className="input" />
      </div>
      <label className="flex items-end gap-2 pb-2 text-sm font-medium text-slate-700">
        <input type="checkbox" name="isActive" defaultChecked={deal ? deal.isActive : true} className="h-4 w-4 accent-awn-700" />
        {d.activeLabel}
      </label>
    </div>
  );
}
