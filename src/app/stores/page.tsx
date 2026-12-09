import type { Metadata } from "next";
import { StoreBox, StoreGrid } from "@/components/cards";
import { listStores } from "@/lib/data";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.stores.title };
}

/** Same store boxes as the homepage "Popular Stores" section. */
export default async function StoresPage() {
  const [{ t, f }, storesList] = await Promise.all([getI18n(), listStores()]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight">{t.stores.title}</h1>
      <p className="mt-1 text-slate-500">{t.stores.subtitle}</p>
      <div className="mt-8">
        <StoreGrid>
          {storesList.map((store) => (
            <StoreBox key={store.id} store={store} t={t} f={f} />
          ))}
        </StoreGrid>
      </div>
    </div>
  );
}
