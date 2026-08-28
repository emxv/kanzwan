import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Sign In" };

export default function AdminLoginPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="mb-6 text-center text-xl font-semibold">Kanzwan Admin</h1>
      <div className="rounded-lg border border-border bg-surface p-6">
        <AdminLoginForm />
      </div>
    </div>
  );
}
