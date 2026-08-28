import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { GITHUB_REPO_URL } from "@/lib/site-config";
import { Logo } from "./logo";
import { FlakyModeToggle } from "./flaky-mode-toggle";

export function Footer() {
  const tNav = useTranslations("nav");
  const tFooter = useTranslations("footer");
  const tLicense = useTranslations("license");

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">{tFooter("rights")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-foreground/30 hover:text-foreground"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/github.svg" alt="" className="h-3.5 w-3.5" />
              {tFooter("github")}
            </a>
            <Link
              href="/license"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-foreground/30 hover:text-foreground"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5">
                <path d="M5 3.5h7l3 3v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
                <path d="M12 3.5V7h3.5" strokeLinejoin="round" />
                <path d="M7 11h6M7 14h6" strokeLinecap="round" />
              </svg>
              {tFooter("license")}
            </Link>
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold">{tFooter("quickLinks")}</h2>
          <ul className="space-y-2 text-sm text-muted">
            <li>
              <Link href="/" className="hover:text-foreground">
                {tNav("home")}
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-foreground">
                {tNav("about")}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-foreground">
                {tNav("contact")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold">{tFooter("legal")}</h2>
          <ul className="space-y-2 text-sm text-muted">
            <li>
              <Link href="/terms" className="hover:text-foreground">
                {tFooter("terms")}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-foreground">
                {tFooter("privacy")}
              </Link>
            </li>
            <li>
              <Link href="/license" className="hover:text-foreground">
                {tLicense("title")}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl justify-center px-4 py-4">
          <FlakyModeToggle />
        </div>
      </div>
    </footer>
  );
}
