import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GITHUB_REPO_URL } from "@/lib/site-config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return { title: t("title") };
}

export default async function AboutPage() {
  const t = await getTranslations("about");
  const steps = t.raw("reportSteps") as string[];

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="mb-4 text-2xl font-semibold">{t("title")}</h1>
      <p className="leading-relaxed text-muted">{t("body")}</p>

      <section className="mt-10 border-t border-border pt-8">
        <h2 className="mb-2 text-lg font-semibold">{t("openSourceTitle")}</h2>
        <p className="leading-relaxed text-muted">
          {t("openSourceBody")}{" "}
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-brand-dark underline"
          >
            {t("githubLink")}
          </a>
        </p>
      </section>

      <section className="mt-10 border-t border-border pt-8">
        <h2 className="mb-2 text-lg font-semibold">{t("testersTitle")}</h2>
        <p className="leading-relaxed text-muted">{t("testersBody")}</p>

        <details className="mt-3 rounded-md border border-border bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium text-brand-dark">
            {t("howToReport")}
          </summary>
          <ol className="mt-3 list-inside list-decimal space-y-2 text-sm leading-relaxed text-muted">
            {steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <a
            href={`${GITHUB_REPO_URL}/issues/new`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
          >
            {t("openIssueLink")}
          </a>
        </details>
      </section>
    </div>
  );
}
