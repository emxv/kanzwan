import type { ReactNode } from "react";
import { requireAdminSession } from "@/lib/require-admin";
import { AdminSidebar } from "@/components/admin/sidebar";
import { Toast } from "@/components/toast";

export default async function AdminDashboardLayout({ children }: { children: ReactNode }) {
  const session = await requireAdminSession();

  return (
    <div className="flex min-h-screen">
      <AdminSidebar username={session.username} />
      <main className="flex-1 p-6">{children}</main>
      <Toast />
    </div>
  );
}
