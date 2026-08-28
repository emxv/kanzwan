"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { DEFAULT_PRODUCTS } from "@/data/default-products";
import { getDemoDelayMs } from "@/lib/demo-delay";
import { Skeleton } from "./skeleton";
import { SafeImage } from "./safe-image";

const RESULT_LIMIT = 6;
const SEARCH_DELAY_MS = 300;

/**
 * Typeahead product search — filters the static default catalog client-side
 * (no server round trip needed), so it works identically with or without a
 * live database. ARIA combobox pattern (role="combobox" + role="listbox"
 * options), keyboard nav mirrors dropdown.tsx. The short artificial delay is
 * there purely so the loading skeleton is actually observable, matching the
 * "wait for the real state, not a fixed timeout" lesson the rest of the demo
 * teaches.
 */
export function SearchBox({ className = "max-w-[240px]" }: { className?: string }) {
  const t = useTranslations("search");
  const locale = useLocale();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listId = useId();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qAr = query.trim();
    if (!q) return [];
    return DEFAULT_PRODUCTS.filter(
      (p) => p.nameEn.toLowerCase().includes(q) || p.nameAr.includes(qAr),
    ).slice(0, RESULT_LIMIT);
  }, [query]);

  // Debounce is triggered directly from the input's onChange handler below
  // (an event, not an effect) — this effect only ever cleans up a pending
  // timer on unmount, so it has nothing to set state about.
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function handleQueryChange(value: string) {
    setQuery(value);
    setActiveIndex(-1);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!value.trim()) {
      setLoading(false);
      setOpen(false);
      return;
    }
    setOpen(true);
    setLoading(true);
    debounceRef.current = setTimeout(() => setLoading(false), getDemoDelayMs(SEARCH_DELAY_MS));
  }

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  function goToProduct(id: string) {
    setOpen(false);
    setQuery("");
    router.push(`/product/${id}`);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!open || loading || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      goToProduct(results[activeIndex].id);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const activeOptionId = activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined;

  return (
    <div ref={rootRef} className={`relative w-full ${className}`}>
      <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" />
          <path strokeLinecap="round" d="m20 20-3.2-3.2" />
        </svg>
      </span>
      <input
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={activeOptionId}
        aria-label={t("placeholder")}
        autoComplete="off"
        value={query}
        onChange={(e) => handleQueryChange(e.target.value)}
        onFocus={() => query.trim() && setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder={t("placeholder")}
        className="w-full rounded-full border border-border bg-surface py-2.5 ps-10 pe-4 text-base shadow-sm transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/40"
      />

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={t("placeholder")}
          className="absolute z-30 mt-2 max-h-96 w-full min-w-[280px] overflow-auto rounded-xl border border-border bg-surface p-1.5 shadow-lg"
        >
          {loading ? (
            <li className="flex items-center gap-3 px-3 py-2.5">
              <Skeleton className="h-11 w-11 shrink-0 rounded-lg" />
              <Skeleton className="h-4 w-3/4" />
            </li>
          ) : results.length === 0 ? (
            <li className="px-3 py-3 text-sm text-muted">{t("noResults")}</li>
          ) : (
            results.map((product, i) => (
              <li
                key={product.id}
                id={`${listId}-option-${i}`}
                role="option"
                aria-selected={i === activeIndex}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => goToProduct(product.id)}
                className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${i === activeIndex ? "bg-background" : ""}`}
              >
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-background">
                  <SafeImage
                    src={product.images[0] ?? "/placeholders/product-1.svg"}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="44px"
                  />
                </span>
                <span>{locale === "ar" ? product.nameAr : product.nameEn}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
