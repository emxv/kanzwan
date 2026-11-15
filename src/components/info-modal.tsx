"use client";

import { useEffect, useRef } from "react";
import { useFocusTrap } from "@/lib/use-focus-trap";

/**
 * Shows a same-origin route inside an <iframe>, in a modal instead of a full
 * page navigation. Used by checkout's Terms/Privacy links specifically so
 * clicking them doesn't lose an in-progress checkout form — the same reason
 * real checkout flows do this. See docs/PLAYWRIGHT_TESTING_GUIDE.md.
 */
export function InfoModal({
  open,
  title,
  src,
  closeLabel,
  onClose,
}: {
  open: boolean;
  title: string;
  src: string;
  closeLabel: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, open);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="info-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-surface shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-border p-4">
          <h2 id="info-modal-title" className="text-base font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="text-lg leading-none text-muted transition-colors hover:text-foreground"
          >
            ×
          </button>
        </div>
        <iframe src={src} title={title} className="w-full flex-1" />
      </div>
    </div>
  );
}
