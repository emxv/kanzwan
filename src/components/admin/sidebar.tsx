import Link from "next/link";
import { logoutAdmin } from "@/lib/admin-login-action";

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/landing", label: "Landing Page" },
  { href: "/admin/currency-rates", label: "Currency Rates" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminSidebar({ username }: { username?: string }) {
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-border bg-surface p-4">
      <div className="mb-6">
        <p className="text-lg font-semibold">Kanzwan Admin</p>
        {username && <p className="text-xs text-muted">Signed in as {username}</p>}
      </div>
      <nav className="flex flex-1 flex-col gap-1 text-sm">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} className="rounded px-3 py-2 hover:bg-background">
            {item.label}
          </Link>
        ))}
      </nav>
      <form action={logoutAdmin}>
        <button
          type="submit"
          className="w-full rounded px-3 py-2 text-start text-sm text-danger hover:bg-background"
        >
          Log out
        </button>
      </form>
    </aside>
  );
}
