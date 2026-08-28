"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCartOnboardingStore } from "@/lib/cart-onboarding-store";
import { useFocusTrap } from "@/lib/use-focus-trap";

const ARROW_W = 64;
const ARROW_H = 90;
// Approximate on-screen position of the arrowhead's tip in the authored
// path below (which points up, unflipped) — used to solve for where to
// place the SVG's box so the tip lands exactly at a target point.
const TIP = { x: 49, y: 11 };
const GAP = 10;

interface ArrowPlacement {
  left: number;
  top: number;
  flipX: boolean;
}

/** Bounding rect of a live onboarding target, or null if it isn't currently rendered/visible (e.g. the desktop cart icon while on a mobile layout). */
function targetRect(id: string): DOMRect | null {
  const el = document.getElementById(id);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? r : null;
}

/** Places a short arrow so its tip sits just above/below the target's center, flipped left/right based on which half of the screen the target is actually in — so it's correct on any screen size and in both LTR/RTL without special-casing either. */
function placeArrow(target: DOMRect, pointsDown: boolean): ArrowPlacement {
  const targetCenterX = target.left + target.width / 2;
  const flipX = targetCenterX < window.innerWidth / 2;
  const tipLocalX = flipX ? ARROW_W - TIP.x : TIP.x;
  const tipLocalY = pointsDown ? ARROW_H - TIP.y : TIP.y;
  const desiredTipX = targetCenterX;
  const desiredTipY = pointsDown ? target.top - GAP : target.bottom + GAP;
  return { left: desiredTipX - tipLocalX, top: desiredTipY - tipLocalY, flipX };
}

/** A loose, sketchy arrow — one authored path, mirrored via CSS transform for the down-pointing / left-pointing variants. */
function HandDrawnArrow({ placement, pointsDown }: { placement: ArrowPlacement; pointsDown: boolean }) {
  const scaleX = placement.flipX ? -1 : 1;
  const scaleY = pointsDown ? -1 : 1;
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${ARROW_W} ${ARROW_H}`}
      className="fixed z-50 h-[90px] w-[64px]"
      style={{ left: placement.left, top: placement.top, transform: `scale(${scaleX}, ${scaleY})` }}
    >
      <path
        d="M14 80 C 30 65, 10 45, 32 28 C 40 22, 44 18, 48 14"
        fill="none"
        stroke="#1a1a1a"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M33 12 L50 10 L44 27"
        fill="none"
        stroke="#1a1a1a"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Shown once ever, the first time a user adds an item to the cart: dims the
 * page, asks whether to go to the cart or keep shopping, and points two
 * hand-drawn arrows at the two places the cart can always be reached from —
 * the header's cart icon (or, on a mobile layout where that's tucked behind
 * the menu button, the menu button itself) and the floating cart button,
 * which is already visible by the time this popup opens.
 */
export function CartOnboardingPopup() {
  const t = useTranslations("cartOnboarding");
  const tCart = useTranslations("cart");
  const open = useCartOnboardingStore((s) => s.open);
  const dismiss = useCartOnboardingStore((s) => s.dismiss);

  const [topArrow, setTopArrow] = useState<ArrowPlacement | null>(null);
  const [bottomArrow, setBottomArrow] = useState<ArrowPlacement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, open);

  useEffect(() => {
    if (!open) return;

    function measure() {
      const headerTarget =
        targetRect("cart-onboarding-target-desktop") ?? targetRect("cart-onboarding-target-mobile");
      const fabTarget = targetRect("cart-onboarding-target-fab");
      setTopArrow(headerTarget ? placeArrow(headerTarget, false) : null);
      setBottomArrow(fabTarget ? placeArrow(fabTarget, true) : null);
    }

    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") dismiss();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, dismiss]);

  if (!open) return null;

  return (
    <div role="presentation" className="fixed inset-0 z-50 bg-black/50" onClick={dismiss}>
      {topArrow && <HandDrawnArrow placement={topArrow} pointsDown={false} />}
      {bottomArrow && <HandDrawnArrow placement={bottomArrow} pointsDown />}
      <div className="flex h-full items-center justify-center p-4">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-onboarding-title"
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm rounded-lg bg-surface p-6 text-center shadow-xl"
        >
          <h2 id="cart-onboarding-title" className="text-base font-semibold">
            {t("title")}
          </h2>
          <p className="mt-2 text-sm text-muted">{t("body")}</p>
          <p className="mt-3 text-xs text-muted">{t("hint")}</p>
          <div className="mt-5 flex flex-col gap-2">
            <Link
              href="/cart"
              onClick={dismiss}
              className="rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
            >
              {tCart("goToCart")}
            </Link>
            <button
              type="button"
              onClick={dismiss}
              className="rounded-md border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-background"
            >
              {tCart("continueShopping")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
