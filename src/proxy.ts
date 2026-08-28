import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Runs on the storefront only — /admin and /api are plain (non-localized)
  // routes and are intentionally excluded.
  matcher: ["/", "/(ar|en)/:path*"],
};
