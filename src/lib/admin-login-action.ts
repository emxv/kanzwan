"use server";

import { redirect } from "next/navigation";
import { attemptAdminLogin } from "./admin-auth";
import { getAdminSession } from "./admin-session";

export interface AdminLoginFailure {
  status: "invalid_credentials" | "locked" | "db_unavailable";
  attemptsRemaining?: number;
  lockedUntil?: string;
}

export async function loginAdmin(username: string, password: string): Promise<AdminLoginFailure> {
  const result = await attemptAdminLogin(username, password);

  if (result.status === "success") {
    const session = await getAdminSession();
    session.isLoggedIn = true;
    session.username = username;
    await session.save();
    redirect("/admin");
  }

  if (result.status === "locked") {
    return { status: "locked", lockedUntil: result.lockedUntil.toISOString() };
  }
  if (result.status === "db_unavailable") {
    return { status: "db_unavailable" };
  }
  return { status: "invalid_credentials", attemptsRemaining: result.attemptsRemaining };
}

export async function logoutAdmin() {
  const session = await getAdminSession();
  session.destroy();
  redirect("/admin/login");
}
