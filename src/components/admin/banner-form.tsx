"use client";

import { useRef, useState, useTransition } from "react";
import { createBanner } from "@/lib/admin-landing-actions";

export function BannerForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await createBanner(formData);
      if (result.success) {
        formRef.current?.reset();
      } else {
        setError(result.error ?? "Something went wrong.");
      }
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="mb-6 flex max-w-lg flex-col gap-3 border-b border-border pb-6"
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Alt text (Arabic)</span>
        <input name="altAr" dir="rtl" required className="rounded border border-border px-3 py-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Alt text (English)</span>
        <input name="altEn" required className="rounded border border-border px-3 py-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Link URL (optional)</span>
        <input name="linkUrl" type="url" className="rounded border border-border px-3 py-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Image</span>
        <input
          type="file"
          name="image"
          data-testid="image-upload-input"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="text-sm"
        />
        <span className="text-xs text-muted">JPG, PNG, or WEBP. Max 1MB.</span>
      </label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
      >
        {pending ? "Adding…" : "Add banner"}
      </button>
    </form>
  );
}
