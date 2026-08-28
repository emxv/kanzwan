import type { Metadata } from "next";
import type { ReactNode } from "react";
import fs from "node:fs";
import path from "node:path";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/**
 * Renders LICENSE.md verbatim (read from disk, not duplicated into
 * messages/*.json) so this page can never drift from the actual license
 * text. Kept English-only regardless of locale, like the source file
 * itself; see src/app/[locale]/terms/page.tsx for the translated summary
 * that links here.
 */

function renderInline(text: string): ReactNode[] {
  const withoutLinks = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/`/g, "");
  return withoutLinks
    .split(/\*\*(.+?)\*\*/g)
    .map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : <span key={i}>{part}</span>));
}

/** Splits a "- item\n  continuation..." block into one joined string per list item. */
function splitListItems(block: string): string[] {
  const items: string[] = [];
  for (const line of block.split("\n")) {
    if (line.startsWith("- ")) {
      items.push(line.slice(2));
    } else if (items.length > 0) {
      items[items.length - 1] += ` ${line.trim()}`;
    }
  }
  return items;
}

function readLicenseBlocks(): string[] {
  const raw = fs.readFileSync(path.join(process.cwd(), "LICENSE.md"), "utf-8");
  // First block is the plain-text title, shown separately as the page <h1>.
  return raw.trim().split(/\n\n+/).slice(1);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "license" });
  return { title: t("title") };
}

export default async function LicensePage() {
  const [t, tCommon, tTerms] = await Promise.all([
    getTranslations("license"),
    getTranslations("common"),
    getTranslations("terms"),
  ]);
  const blocks = readLicenseBlocks();

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="mb-2 text-2xl font-semibold">{t("title")}</h1>
      <p className="mb-8 text-sm text-muted">{t("note")}</p>
      <div className="space-y-4" dir="ltr">
        {blocks.map((block, i) => {
          if (block.startsWith("## ")) {
            return (
              <h2 key={i} className="pt-4 text-lg font-semibold">
                {renderInline(block.slice(3))}
              </h2>
            );
          }
          if (block.startsWith("- ")) {
            return (
              <ul key={i} className="list-inside list-disc space-y-2 text-sm leading-relaxed">
                {splitListItems(block).map((item, j) => (
                  <li key={j}>{renderInline(item)}</li>
                ))}
              </ul>
            );
          }
          if (block.startsWith("> ")) {
            const text = block
              .split("\n")
              .map((line) => line.replace(/^>\s?/, ""))
              .join(" ");
            return (
              <blockquote key={i} className="border-s-4 border-border ps-4 text-sm text-muted">
                {renderInline(text)}
              </blockquote>
            );
          }
          return (
            <p key={i} className="text-sm leading-relaxed">
              {renderInline(block.replace(/\n/g, " "))}
            </p>
          );
        })}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-6 text-sm">
        <span className="text-muted">{tCommon("seeAlso")}:</span>
        <Link href="/terms" className="font-medium text-brand-dark underline">
          {tTerms("title")}
        </Link>
      </div>
    </div>
  );
}
