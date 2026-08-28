/**
 * Next.js shows this automatically while any page under [locale] is
 * rendering — every page here is an async Server Component reading the
 * catalog/currency data, so this covers every storefront navigation
 * (clicking a product from the homepage, etc.) with a full-screen blurred
 * overlay instead of a page that looks frozen mid-navigation.
 */
export default function LocaleLoading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-sm">
      <span
        role="status"
        aria-label="Loading"
        className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-brand"
      />
    </div>
  );
}
