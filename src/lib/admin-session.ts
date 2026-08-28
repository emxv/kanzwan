import { cookies } from "next/headers";
import { getIronSession, type SessionOptions } from "iron-session";

export interface AdminSessionData {
  isLoggedIn: boolean;
  username?: string;
}

function getSessionOptions(): SessionOptions {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error(
      "SESSION_SECRET must be set to a random string of at least 32 characters (see .env.example).",
    );
  }
  return {
    password: sessionSecret,
    cookieName: "kanzwan_admin_session",
    cookieOptions: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "lax",
    },
  };
}

export async function getAdminSession() {
  return getIronSession<AdminSessionData>(await cookies(), getSessionOptions());
}
