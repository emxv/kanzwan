import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "terms" });
  return { title: t("title") };
}

export default async function TermsPage() {
  const [t, tCommon, tPrivacy] = await Promise.all([
    getTranslations("terms"),
    getTranslations("common"),
    getTranslations("privacy"),
  ]);
  const points = t.raw("points") as string[];

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="mb-2 text-2xl font-semibold">{t("title")}</h1>
      <p className="mb-6 text-muted">{t("intro")}</p>
      <ul className="list-inside list-disc space-y-3 leading-relaxed">
        {points.map((point, i) => (
          <li key={i}>{point}</li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-6 text-sm">
        <span className="text-muted">{tCommon("seeAlso")}:</span>
        <Link href="/privacy" className="font-medium text-brand-dark underline">
          {tPrivacy("title")}
        </Link>
        <Link href="/license" className="font-medium text-brand-dark underline">
          {t("viewFullLicense")}
        </Link>
      </div>
    </div>
  );
}
