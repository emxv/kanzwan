"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { validateImageFileFast } from "@/lib/image-validation";
import type { ProductActionResult } from "@/lib/admin-product-actions";

interface ProductInitial {
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  priceBeforeSar: number | string;
  priceAfterSar: number | string | null;
  quantity: number;
  stockOverride: "IN_STOCK" | "OUT_OF_STOCK" | null;
  paymentOutcome: "SUCCEEDS" | "FAILS";
  categoryId: string | null;
  images: string[];
}

export function ProductForm({
  action,
  categories,
  initial,
  redirectTo,
}: {
  action: (formData: FormData) => Promise<ProductActionResult>;
  categories: { id: string; nameEn: string }[];
  initial?: ProductInitial;
  redirectTo: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [pending, startTransition] = useTransition();

  function handleImagesChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFileError(null);
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    for (const file of files) {
      const err = validateImageFileFast(file);
      if (err) {
        setFileError(`${file.name}: ${err}`);
        e.target.value = "";
        return;
      }
    }
    setImages(files.map((f) => URL.createObjectURL(f)));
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
    <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name (Arabic)" name="nameAr" defaultValue={initial?.nameAr} dir="rtl" required />
        <Field label="Name (English)" name="nameEn" defaultValue={initial?.nameEn} required />
      </div>

      <TextArea label="Description (Arabic)" name="descriptionAr" defaultValue={initial?.descriptionAr} dir="rtl" required />
      <TextArea label="Description (English)" name="descriptionEn" defaultValue={initial?.descriptionEn} required />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field
          label="Price before (SAR)"
          name="priceBeforeSar"
          type="number"
          step="0.01"
          min="0.01"
          defaultValue={initial?.priceBeforeSar}
          required
        />
        <Field
          label="Price after (SAR, optional)"
          name="priceAfterSar"
          type="number"
          step="0.01"
          min="0.01"
          defaultValue={initial?.priceAfterSar ?? ""}
        />
        <Field
          label="Quantity"
          name="quantity"
          type="number"
          step="1"
          min="0"
          defaultValue={initial?.quantity ?? 0}
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SelectField
          label="Stock status"
          name="stockOverride"
          defaultValue={initial?.stockOverride ?? "AUTO"}
          options={[
            { value: "AUTO", label: "Auto (from quantity)" },
            { value: "IN_STOCK", label: "Force in stock" },
            { value: "OUT_OF_STOCK", label: "Force out of stock" },
          ]}
        />
        <SelectField
          label="Payment outcome"
          name="paymentOutcome"
          defaultValue={initial?.paymentOutcome ?? "SUCCEEDS"}
          options={[
            { value: "SUCCEEDS", label: "Succeeds" },
            { value: "FAILS", label: "Fails (simulated decline)" },
          ]}
        />
        <SelectField
          label="Category"
          name="categoryId"
          defaultValue={initial?.categoryId ?? ""}
          options={[
            { value: "", label: "— None —" },
            ...categories.map((c) => ({ value: c.id, label: c.nameEn })),
          ]}
        />
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">
          Images {initial ? "(uploading new files replaces all existing images)" : ""}
        </span>
        <input
          type="file"
          name="images"
          data-testid="image-upload-input"
          multiple
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleImagesChange}
          className="text-sm"
        />
        <span className="text-xs text-muted">JPG, PNG, or WEBP. Max 1MB each. At least one required.</span>
        {fileError && <span className="text-xs text-danger">{fileError}</span>}
      </label>

      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- transient local/preview thumbnails
            <img key={`${src}-${i}`} src={src} alt="" className="h-20 w-20 rounded border border-border object-cover" />
          ))}
        </div>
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

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  step,
  min,
  dir,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string | number | null;
  type?: string;
  step?: string;
  min?: string;
  dir?: "rtl" | "ltr";
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        name={name}
        type={type}
        step={step}
        min={min}
        dir={dir}
        required={required}
        defaultValue={defaultValue ?? undefined}
        className="rounded border border-border px-3 py-2"
      />
    </label>
  );
}

function TextArea({
  label,
  name,
  defaultValue,
  dir,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  dir?: "rtl" | "ltr";
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <textarea
        name={name}
        dir={dir}
        required={required}
        defaultValue={defaultValue}
        rows={3}
        className="rounded border border-border px-3 py-2"
      />
    </label>
  );
}

function SelectField({
  label,
  name,
  defaultValue,
  options,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  options: { value: string; label: ReactNode }[];
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <select name={name} defaultValue={defaultValue} className="rounded border border-border px-3 py-2">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
