import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { BUILTIN_LOGO_VERSION, getLogoInfo } from "@/lib/brand";
import { getI18n, getLocale } from "@/lib/i18n";
import "./globals.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [{ t }, logo] = await Promise.all([getI18n(), getLogoInfo()]);
  const v = logo?.version ?? BUILTIN_LOGO_VERSION;
  return {
    title: { default: t.meta.title, template: "%s · AwnPay Cashback" },
    description: t.meta.description,
    applicationName: "AwnPay",
    // Favicon = the AwnPay logo (uploaded file, or the built-in recreated logo).
    icons: {
      icon: [{ url: `/brand/favicon?v=${v}`, type: "image/png", sizes: "256x256" }],
      shortcut: [{ url: `/brand/favicon?v=${v}`, type: "image/png" }],
      apple: [{ url: `/brand/apple-icon?v=${v}`, type: "image/png", sizes: "180x180" }],
    },
  };
}

export const viewport: Viewport = { themeColor: "#1d4ed8" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
