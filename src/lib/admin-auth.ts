import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { withTimeout } from "./with-timeout";

/** Not admin-configurable per the brief — only the cooldown duration is. */
const MAX_FAILED_ATTEMPTS = 3;
const DEFAULT_LOCKOUT_MINS = 15;

export type LoginResult =
  | { status: "success" }
  | { status: "invalid_credentials"; attemptsRemaining: number }
  | { status: "locked"; lockedUntil: Date }
  | { status: "db_unavailable" };

async function getOrCreateSettings() {
  return withTimeout(() =>
    prisma.adminSettings.upsert({
      where: { id: "singleton" },
      update: {},
      create: { id: "singleton", lockoutDurationMins: DEFAULT_LOCKOUT_MINS },
    }),
  );
}

/**
 * Unlike the storefront, admin login has no offline fallback — it either
 * reaches the database or it doesn't, there's no static account to fall
 * back to. The whole attempt is wrapped in one try/catch (rather than
 * threading error handling through each call) so a database outage always
 * surfaces as a clean `db_unavailable` result instead of an unhandled
 * Prisma exception crashing to Next's raw error overlay.
 */
export async function attemptAdminLogin(
  username: string,
  password: string,
): Promise<LoginResult> {
  try {
    const user = await withTimeout(() => prisma.adminUser.findUnique({ where: { username } }));

    // Don't reveal whether the username exists; behave like a normal failed
    // attempt against a dummy hash so timing doesn't leak it either.
    if (!user) {
      await bcrypt.compare(password, "$2b$10$invalidsaltinvalidsaltinvalidsaltinva");
      return { status: "invalid_credentials", attemptsRemaining: MAX_FAILED_ATTEMPTS };
    }

    const now = new Date();

    if (user.lockedUntil && user.lockedUntil > now) {
      return { status: "locked", lockedUntil: user.lockedUntil };
    }

    // Cooldown has elapsed (or there was none) — clear stale lock state before checking the password.
    if (user.lockedUntil && user.lockedUntil <= now) {
      await withTimeout(() =>
        prisma.adminUser.update({
          where: { id: user.id },
          data: { failedAttempts: 0, lockedUntil: null },
        }),
      );
      user.failedAttempts = 0;
      user.lockedUntil = null;
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (passwordMatches) {
      await withTimeout(() =>
        prisma.adminUser.update({
          where: { id: user.id },
          data: { failedAttempts: 0, lockedUntil: null },
        }),
      );
      return { status: "success" };
    }

    const failedAttempts = user.failedAttempts + 1;

    if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
      const settings = await getOrCreateSettings();
      const lockedUntil = new Date(
        now.getTime() + settings.lockoutDurationMins * 60_000,
      );
      await withTimeout(() =>
        prisma.adminUser.update({
          where: { id: user.id },
          data: { failedAttempts, lockedUntil },
        }),
      );
      return { status: "locked", lockedUntil };
    }

    await withTimeout(() =>
      prisma.adminUser.update({
        where: { id: user.id },
        data: { failedAttempts },
      }),
    );
    return {
      status: "invalid_credentials",
      attemptsRemaining: MAX_FAILED_ATTEMPTS - failedAttempts,
    };
  } catch {
    return { status: "db_unavailable" };
  }
}
