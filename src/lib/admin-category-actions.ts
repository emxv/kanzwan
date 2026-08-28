"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "./require-admin";
import { validateImageFileServer } from "./image-validation.server";
import { deleteImage, uploadImage } from "./object-storage";
import { prisma } from "./prisma";

export interface CategoryActionResult {
  success: boolean;
  error?: string;
}

function revalidateCategoryPaths() {
  revalidatePath("/admin/categories");
  revalidatePath("/[locale]", "layout");
}

export async function createCategory(formData: FormData): Promise<CategoryActionResult> {
  await requireAdminSession();

  const nameAr = String(formData.get("nameAr") ?? "").trim();
  const nameEn = String(formData.get("nameEn") ?? "").trim();
  const banner = formData.get("banner");

  if (!nameAr || !nameEn) {
    return { success: false, error: "Arabic and English names are both required." };
  }
  if (!(banner instanceof File) || banner.size === 0) {
    return { success: false, error: "A banner image is required." };
  }

  const validated = await validateImageFileServer(banner);
  if (!validated.valid) {
    return { success: false, error: validated.error };
  }

  let bannerImageUrl: string;
  try {
    bannerImageUrl = await uploadImage("banners", validated.buffer, validated.mime);
  } catch {
    return { success: false, error: "Image storage is unavailable right now. Try again in a moment." };
  }
  await prisma.category.create({ data: { nameAr, nameEn, bannerImageUrl } });
  revalidateCategoryPaths();
  return { success: true };
}

export async function updateCategory(id: string, formData: FormData): Promise<CategoryActionResult> {
  await requireAdminSession();

  const nameAr = String(formData.get("nameAr") ?? "").trim();
  const nameEn = String(formData.get("nameEn") ?? "").trim();
  const banner = formData.get("banner");

  if (!nameAr || !nameEn) {
    return { success: false, error: "Arabic and English names are both required." };
  }

  let bannerImageUrl: string | undefined;
  let previousBannerUrl: string | undefined;
  if (banner instanceof File && banner.size > 0) {
    const validated = await validateImageFileServer(banner);
    if (!validated.valid) return { success: false, error: validated.error };
    // Fetched before the upload so the old banner can be cleaned up from
    // storage after the new one is saved — otherwise it'd stay orphaned.
    previousBannerUrl = (await prisma.category.findUnique({ where: { id }, select: { bannerImageUrl: true } }))
      ?.bannerImageUrl;
    try {
      bannerImageUrl = await uploadImage("banners", validated.buffer, validated.mime);
    } catch {
      return { success: false, error: "Image storage is unavailable right now. Try again in a moment." };
    }
  }

  await prisma.category.update({
    where: { id },
    data: { nameAr, nameEn, ...(bannerImageUrl ? { bannerImageUrl } : {}) },
  });
  revalidateCategoryPaths();

  if (previousBannerUrl) {
    await deleteImage("banners", previousBannerUrl).catch(() => {});
  }

  return { success: true };
}

export async function deleteCategory(id: string): Promise<CategoryActionResult> {
  await requireAdminSession();
  const deleted = await prisma.category.delete({ where: { id } });
  revalidateCategoryPaths();
  await deleteImage("banners", deleted.bannerImageUrl).catch(() => {});
  return { success: true };
}
