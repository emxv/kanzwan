"use client";

import { useState, useTransition } from "react";
import { loginAdmin, type AdminLoginFailure } from "@/lib/admin-login-action";

export function AdminLoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<AdminLoginFailure | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await loginAdmin(username, password);
      setError(result);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Username</span>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="rounded border border-border px-3 py-2"
          autoComplete="username"
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Password</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded border border-border px-3 py-2"
          autoComplete="current-password"
          required
        />
      </label>

      {error?.status === "invalid_credentials" && (
        <p className="text-sm text-danger">
          Invalid username or password.
          {typeof error.attemptsRemaining === "number" && (
            <>
              {" "}
              {error.attemptsRemaining} attempt{error.attemptsRemaining === 1 ? "" : "s"} remaining before
              lockout.
            </>
          )}
        </p>
      )}
      {error?.status === "locked" && (
        <p className="text-sm text-danger">
          This account is locked due to too many failed attempts. Try again after{" "}
          {error.lockedUntil ? new Date(error.lockedUntil).toLocaleTimeString() : "the cooldown period"}.
        </p>
      )}
      {error?.status === "db_unavailable" && (
        <p className="text-sm text-danger">
          Can&apos;t reach the database right now. Admin login needs a live database connection — check
          the database configuration and try again.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-brand py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
