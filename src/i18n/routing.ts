import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ar", "en"],
  defaultLocale: "ar",
  localePrefix: "always",
  // Locale is fully determined by the URL segment (no middleware reads a
  // cookie to redirect "/") — next-intl's default NEXT_LOCALE cookie would
  // do nothing but sit on the visitor's device, so it's disabled outright.
  localeCookie: false,
});

export type AppLocale = (typeof routing.locales)[number];
