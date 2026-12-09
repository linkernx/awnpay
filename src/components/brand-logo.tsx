import { AwnPayLogo } from "@/components/awnpay-logo";
import type { LogoInfo } from "@/lib/brand";

/** Header logo: the uploaded logo file if present, otherwise the built-in recreated logo. */
export function BrandLogo({ logo, className = "h-11 w-auto sm:h-14" }: { logo: LogoInfo | null; className?: string }) {
  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/brand/logo?v=${logo.version}`}
        alt="AwnPay Cashback"
        width={logo.headerWidth ?? undefined}
        height={logo.headerHeight ?? undefined}
        className={className}
        fetchPriority="high"
      />
    );
  }
  return <AwnPayLogo className={className} />;
}
