import { Link } from "@/i18n/navigation";

/**
 * The brand name is fixed Arabic regardless of the active locale/currency —
 * intentionally not run through next-intl, per the brief.
 */
export function Logo() {
  return (
    <Link
      href="/"
      lang="ar"
      dir="rtl"
      className="text-2xl font-bold tracking-tight text-brand-dark"
    >
      كنزوان
    </Link>
  );
}
