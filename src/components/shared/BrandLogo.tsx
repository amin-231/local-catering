/**
 * @fileoverview Reusable brand mark & live business name wordmark shown in the
 * storefront header/footer, admin header, and printable receipts.
 */
import { UtensilsCrossed } from "lucide-react";

interface BrandLogoProps {
  /** Business name pulled from `siteSettings/business` (defaults to "Local Catering"). */
  name?: string;
  /** Optional custom uploaded logo data URL from Admin → Contact Info. */
  logoDataUrl?: string;
  /** Visual size variant. */
  size?: "sm" | "md";
  /** Optional subtitle shown beside/under the brand name. */
  subtitle?: string;
}

/** Clean white-label logo badge that updates automatically when name or logo changes. */
export default function BrandLogo({
  name = "Local Catering",
  logoDataUrl,
  size = "md",
  subtitle,
}: BrandLogoProps) {
  const displayName = name.trim() || "Local Catering";
  const isSm = size === "sm";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {logoDataUrl ? (
        <img
          src={logoDataUrl}
          alt={`${displayName} logo`}
          className={`${
            isSm ? "h-8 w-8 rounded-lg" : "h-9 w-9 rounded-xl"
          } object-cover border border-slate-200 bg-white shadow-xs shrink-0`}
        />
      ) : (
        <span
          className={`${
            isSm ? "h-8 w-8 rounded-lg" : "h-9 w-9 rounded-xl"
          } bg-gradient-to-br from-amber-500 to-amber-700 text-white flex items-center justify-center shadow-xs shrink-0`}
        >
          <UtensilsCrossed className={isSm ? "w-4 h-4" : "w-5 h-5"} />
        </span>
      )}
      <span className="flex flex-col leading-tight text-left">
        <span
          className={`${
            isSm ? "text-sm" : "text-base"
          } font-bold tracking-tight text-slate-900`}
        >
          {displayName}
        </span>
        {subtitle && (
          <span className="text-[10px] font-medium text-slate-500">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
