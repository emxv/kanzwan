"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export function LanguageSwitcher() {
  const t = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div
      role="group"
      aria-label={t("language")}
      className="inline-flex items-center gap-0.5 rounded-full border border-border bg-background p-0.5 text-sm"
    >
      {routing.locales.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => router.replace(pathname, { locale: l })}
          aria-pressed={l === locale}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium transition-colors ${
            l === locale ? "bg-brand text-white" : "text-muted hover:text-foreground"
          }`}
        >
          {l === "ar" && (
            // eslint-disable-next-line @next/next/no-img-element -- tiny static icon, same pattern as footer.tsx's GitHub mark
            <img src="/icons/palestine-flag.png" alt="" className="h-4 w-4 shrink-0 rounded-full" />
          )}
          {l === "ar" ? t("arabic") : t("english")}
        </button>
      ))}
    </div>
  );
}
