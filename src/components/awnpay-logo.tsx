import { LOGO } from "@/lib/logo-paths";

/**
 * AwnPay logo recreated in code from the approved awnpay-logo-final.png:
 * deep green "Awn", gold "Pay", gold ৳ coin with a circular return arrow inside the A,
 * "CASHBACK" in small grey letters below.
 */
export function AwnPayLogo({ className, title = "AwnPay Cashback" }: { className?: string; title?: string }) {
  return (
    <svg viewBox={LOGO.viewBox} className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      <title>{title}</title>
      <path d={LOGO.arcs} fill="none" stroke={LOGO.gold} strokeWidth={26} />
      <path d={LOGO.arrow} fill={LOGO.gold} stroke={LOGO.gold} strokeWidth={6} strokeLinejoin="round" />
      <path d={LOGO.letterA} fill={LOGO.green} fillRule="evenodd" stroke={LOGO.green} strokeWidth={6} strokeLinejoin="round" />
      <path d={LOGO.dome} fill={LOGO.gold} />
      <path d={LOGO.taka} fill={LOGO.gold} stroke={LOGO.green} strokeWidth={7} strokeLinejoin="round" paintOrder="stroke" />
      <path d={LOGO.wn} fill={LOGO.green} stroke={LOGO.green} strokeWidth={5} strokeLinejoin="round" />
      <path d={LOGO.pay} fill={LOGO.gold} stroke={LOGO.gold} strokeWidth={5} strokeLinejoin="round" />
      <path d={LOGO.cashback} fill={LOGO.grey} />
    </svg>
  );
}
