"use client";

import { useEffect, useRef } from "react";

const TAG_NAME = "kanzwan-rating";

/**
 * A native Shadow DOM custom element — the realistic "embedded third-party
 * review widget" pattern real product pages use (Trustpilot/Yotpo-style),
 * chosen deliberately for style isolation from the host page. The 5 star
 * icons inside the open shadow root are decorative/unlabeled on purpose:
 * the aggregate `aria-label` on the host element carries the real
 * accessible name, so finding an individual star needs a CSS/XPath
 * child-position selector *inside* the shadow root — a combined
 * shadow-piercing + locator-priority lesson. See docs/PLAYWRIGHT_TESTING_GUIDE.md.
 *
 * Defined lazily inside this function rather than as a module-scope
 * `class ... extends HTMLElement`: Next.js still evaluates this client
 * component's module during server rendering (only the actual React render
 * is client-only), and `HTMLElement` doesn't exist as a global in Node, so a
 * top-level class extending it throws a ReferenceError and crashes SSR for
 * the whole page. Wrapping it in a function means `HTMLElement` is only
 * resolved when this actually runs, client-side, from the effect below.
 */
function defineRatingElement() {
  if (typeof window === "undefined" || customElements.get(TAG_NAME)) return;

  class KanzwanRatingElement extends HTMLElement {
    connectedCallback() {
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      this.renderStars();
    }

    renderStars() {
      const root = this.shadowRoot;
      if (!root) return;
      const rating = parseFloat(this.getAttribute("rating") ?? "0");
      const count = this.getAttribute("count") ?? "0";
      const fullStars = Math.round(rating);
      const starsHtml = Array.from(
        { length: 5 },
        (_, i) => `<span class="star${i < fullStars ? " filled" : ""}">★</span>`,
      ).join("");

      root.innerHTML = `
        <style>
          :host { display: inline-flex; align-items: center; gap: 0.5rem; }
          .stars { display: inline-flex; }
          .star { font-size: 1rem; line-height: 1; color: #d8d2c4; }
          .star.filled { color: #d4a72c; }
          .count { font-size: 0.75rem; color: #6b6152; }
        </style>
        <span class="stars">${starsHtml}</span>
        <span class="count">(${count})</span>
      `;
    }
  }

  customElements.define(TAG_NAME, KanzwanRatingElement);
}

export function RatingWidget({ rating, count, label }: { rating: number; count: number; label: string }) {
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    defineRatingElement();
    const container = containerRef.current;
    if (!container) return;

    const el = document.createElement(TAG_NAME);
    el.setAttribute("rating", rating.toFixed(1));
    el.setAttribute("count", String(count));
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", label);
    container.appendChild(el);
    return () => {
      container.removeChild(el);
    };
  }, [rating, count, label]);

  return <span ref={containerRef} data-testid="rating-widget" />;
}
