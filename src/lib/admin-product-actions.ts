"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "./require-admin";
import { validateImageFileServer } from "./image-validation.server";
import { deleteImage, uploadImage } from "./object-storage";
import { prisma } from "./prisma";
import type { PaymentOutcome, StockStatus } from "@prisma/client";

export interface ProductActionResult {
  success: boolean;
  error?: string;
}

function revalidateProductPaths() {
  revalidatePath("/admin/products");
  revalidatePath("/[locale]", "layout");
}

interface ParsedProductFields {
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  priceBeforeSar: number;
  priceAfterSar: number | null;
  quantity: number;
  stockOverride: StockStatus | null;
  paymentOutcome: PaymentOutcome;
  categoryId: string | null;
}

function parseFields(formData: FormData): ParsedProductFields | { error: string } {
  const nameAr = String(formData.get("nameAr") ?? "").trim();
  const nameEn = String(formData.get("nameEn") ?? "").trim();
  const descriptionAr = String(formData.get("descriptionAr") ?? "").trim();
  const descriptionEn = String(formData.get("descriptionEn") ?? "").trim();
  if (!nameAr || !nameEn || !descriptionAr || !descriptionEn) {
    return { error: "Arabic and English name and description are all required." };
  }

  const priceBeforeSar = Number(formData.get("priceBeforeSar"));
  if (!Number.isFinite(priceBeforeSar) || priceBeforeSar <= 0) {
    return { error: "Price before discount must be a positive number." };
  }

  const priceAfterRaw = String(formData.get("priceAfterSar") ?? "").trim();
  let priceAfterSar: number | null = null;
  if (priceAfterRaw) {
    priceAfterSar = Number(priceAfterRaw);
    if (!Number.isFinite(priceAfterSar) || priceAfterSar <= 0 || priceAfterSar >= priceBeforeSar) {
      return { error: "Price after discount must be a positive number less than the price before discount." };
    }
  }

  const quantity = Number(formData.get("quantity"));
  if (!Number.isInteger(quantity) || quantity < 0) {
    return { error: "Quantity must be a whole number of 0 or more." };
  }

  const stockOverrideRaw = String(formData.get("stockOverride") ?? "AUTO");
  const stockOverride: StockStatus | null =
    stockOverrideRaw === "IN_STOCK" || stockOverrideRaw === "OUT_OF_STOCK" ? stockOverrideRaw : null;

  const paymentOutcomeRaw = String(formData.get("paymentOutcome") ?? "SUCCEEDS");
  const paymentOutcome: PaymentOutcome = paymentOutcomeRaw === "FAILS" ? "FAILS" : "SUCCEEDS";

  const categoryIdRaw = String(formData.get("categoryId") ?? "").trim();
  const categoryId = categoryIdRaw || null;

  return {
    nameAr,
    nameEn,
    descriptionAr,
    descriptionEn,
    priceBeforeSar,
    priceAfterSar,
    quantity,
    stockOverride,
    paymentOutcome,
    categoryId,
  };
}

async function uploadProductImages(formData: FormData): Promise<{ urls: string[] } | { error: string }> {
  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { urls: [] };

  const urls: string[] = [];
  try {
    for (const file of files) {
      const validated = await validateImageFileServer(file);
      if (!validated.valid) return { error: `${file.name}: ${validated.error}` };
      urls.push(await uploadImage("products", validated.buffer, validated.mime));
    }
  } catch {
    return { error: "Image storage is unavailable right now. Try again in a moment." };
  }
  return { urls };
}

export async function createProduct(formData: FormData): Promise<ProductActionResult> {
  await requireAdminSession();

  const parsed = parseFields(formData);
  if ("error" in parsed) return { success: false, error: parsed.error };

  const uploaded = await uploadProductImages(formData);
  if ("error" in uploaded) return { success: false, error: uploaded.error };
  if (uploaded.urls.length === 0) return { success: false, error: "At least one product image is required." };

  await prisma.product.create({ data: { ...parsed, images: uploaded.urls } });
  revalidateProductPaths();
  return { success: true };
}

export async function updateProduct(id: string, formData: FormData): Promise<ProductActionResult> {
  await requireAdminSession();

  const parsed = parseFields(formData);
  if ("error" in parsed) return { success: false, error: parsed.error };

  const uploaded = await uploadProductImages(formData);
  if ("error" in uploaded) return { success: false, error: uploaded.error };

  // Fetched before the update (only when new images actually replace the old
  // ones) so the previous files can be cleaned up from storage afterward —
  // otherwise they'd stay orphaned in the bucket forever.
  const previous =
    uploaded.urls.length > 0 ? await prisma.product.findUnique({ where: { id }, select: { images: true } }) : null;

  await prisma.product.update({
    where: { id },
    data: { ...parsed, ...(uploaded.urls.length > 0 ? { images: uploaded.urls } : {}) },
  });
  revalidateProductPaths();

  if (previous) {
    await Promise.allSettled(previous.images.map((url) => deleteImage("products", url)));
  }

  return { success: true };
}

export async function deleteProduct(id: string): Promise<ProductActionResult> {
  await requireAdminSession();
  const deleted = await prisma.product.delete({ where: { id } });
  revalidateProductPaths();
  await Promise.allSettled(deleted.images.map((url) => deleteImage("products", url)));
  return { success: true };
}
