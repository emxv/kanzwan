"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { validateImageFileFast } from "@/lib/image-validation";
import type { CategoryActionResult } from "@/lib/admin-category-actions";

export function CategoryForm({
  action,
  initial,
  redirectTo,
}: {
  action: (formData: FormData) => Promise<CategoryActionResult>;
  initial?: { nameAr: string; nameEn: string; bannerImageUrl: string };
  redirectTo: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(initial?.bannerImageUrl ?? null);
  const [pending, startTransition] = useTransition();

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setFileError(null);
    if (!file) return;
    const err = validateImageFileFast(file);
    if (err) {
      setFileError(err);
      e.target.value = "";
      return;
    }
    setPreview(URL.createObjectURL(file));
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await action(formData);
      if (result.success) {
        router.push(redirectTo);
        router.refresh();
      } else {
        setError(result.error ?? "Something went wrong.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-lg flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Name (Arabic)</span>
        <input
          name="nameAr"
          defaultValue={initial?.nameAr}
          dir="rtl"
          required
          className="rounded border border-border px-3 py-2"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Name (English)</span>
        <input
          name="nameEn"
          defaultValue={initial?.nameEn}
          required
          className="rounded border border-border px-3 py-2"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">
          Banner image {initial ? "(leave empty to keep current)" : ""}
        </span>
        <input
          type="file"
          name="banner"
          data-testid="image-upload-input"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="text-sm"
        />
        <span className="text-xs text-muted">JPG, PNG, or WEBP. Max 1MB.</span>
        {fileError && <span className="text-xs text-danger">{fileError}</span>}
      </label>
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element -- transient local/preview thumbnail, not a remote asset worth optimizing
        <img
          src={preview}
          alt=""
          className="aspect-[2/1] w-full max-w-xs rounded border border-border object-cover"
        />
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-md bg-brand px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
