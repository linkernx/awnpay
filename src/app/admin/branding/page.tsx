import type { Metadata } from "next";
import { BrandLogo } from "@/components/brand-logo";
import { LogoUploader } from "@/components/logo-uploader";
import { requireAdmin } from "@/lib/auth";
import { BUILTIN_LOGO_VERSION, getLogoInfo } from "@/lib/brand";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.navLogo };
}

export default async function BrandingPage() {
  await requireAdmin();
  const [{ t, f }, logo] = await Promise.all([getI18n(), getLogoInfo()]);
  const b = t.admin.br;
  const v = logo?.version ?? BUILTIN_LOGO_VERSION;

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <h2 className="text-lg font-bold">{b.title}</h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">{logo ? b.uploaded : b.builtIn}</p>
        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          <figure className="rounded-2xl border border-slate-200 p-4">
            <figcaption className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{b.header}</figcaption>
            <div className="mt-3 flex h-24 items-center rounded-xl border border-slate-200 bg-white px-4 shadow-sm">
              <BrandLogo logo={logo} className="h-14 w-auto" />
            </div>
          </figure>
          <figure className="rounded-2xl border border-slate-200 p-4">
            <figcaption className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{b.favicon}</figcaption>
            <div className="mt-3 flex items-end gap-3">
              {[16, 32, 64].map((size) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={size} src={`/brand/favicon?v=${v}`} width={size} height={size} alt="" className="rounded border border-slate-200 bg-white" />
              ))}
            </div>
          </figure>
          <figure className="rounded-2xl border border-slate-200 p-4">
            <figcaption className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{b.original}</figcaption>
            <div className="mt-3 flex h-24 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/brand/original?v=${v}`} alt="" className="max-h-full w-auto" />
            </div>
            {logo ? (
              <p className="mt-2 text-xs break-all text-slate-500">
                {logo.originalName} · {logo.width}×{logo.height}px · {f.dateTime(logo.updatedAt)}
              </p>
            ) : null}
          </figure>
        </div>
      </section>
      <section className="card p-6">
        <h2 className="text-lg font-bold">{b.upload}</h2>
        <div className="mt-4">
          <LogoUploader
            canRemove={logo?.source === "upload"}
            labels={{
              drop: b.drop,
              formats: b.formats,
              uploadBtn: b.uploadBtn,
              uploading: b.uploading,
              clear: b.clear,
              remove: b.remove,
              removing: b.removing,
              confirmRemove: b.confirmRemove,
              saved: b.saved,
              removed: b.removed,
              badType: b.badType,
              tooBig: b.tooBig,
              failed: b.failed,
            }}
          />
        </div>
      </section>
    </div>
  );
}
