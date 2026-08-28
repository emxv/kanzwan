"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "./require-admin";
import { validateImageFileServer } from "./image-validation.server";
import { uploadImage } from "./object-storage";
import { prisma } from "./prisma";
import type { LandingRefType } from "@prisma/client";

export interface LandingActionResult {
  success: boolean;
  error?: string;
}

function revalidateLandingPaths() {
  revalidatePath("/admin/landing");
  revalidatePath("/[locale]", "layout");
}

export async function updateSectionMeta(id: string, formData: FormData): Promise<void> {
  await requireAdminSession();
  const visible = formData.get("visible") === "on";
  const orderRaw = Number(formData.get("order"));
  const order = Number.isFinite(orderRaw) ? orderRaw : 0;
  await prisma.landingSection.update({ where: { id }, data: { visible, order } });
  revalidateLandingPaths();
}

/** Replaces all items of `refType` on a section with the checked selection + per-item order. */
export async function updateSectionItems(
  sectionId: string,
  refType: LandingRefType,
  formData: FormData,
): Promise<void> {
  await requireAdminSession();

  const selectedIds = formData.getAll("selected").map(String);
  const items = selectedIds.map((refId, idx) => {
    const order = Number(formData.get(`order_${refId}`));
    return { refId, order: Number.isFinite(order) ? order : idx };
  });

  await prisma.$transaction([
    prisma.landingSectionItem.deleteMany({ where: { landingSectionId: sectionId, refType } }),
    ...items.map((item) =>
      prisma.landingSectionItem.create({
        data: { landingSectionId: sectionId, refType, refId: item.refId, order: item.order },
      }),
    ),
  ]);
  revalidateLandingPaths();
}

export async function createBanner(formData: FormData): Promise<LandingActionResult> {
  await requireAdminSession();

  const altAr = String(formData.get("altAr") ?? "").trim();
  const altEn = String(formData.get("altEn") ?? "").trim();
  const linkUrlRaw = String(formData.get("linkUrl") ?? "").trim();
  const image = formData.get("image");

  if (!altAr || !altEn) {
    return { success: false, error: "Arabic and English alt text are both required." };
  }
  if (!(image instanceof File) || image.size === 0) {
    return { success: false, error: "A banner image is required." };
  }

  const validated = await validateImageFileServer(image);
  if (!validated.valid) return { success: false, error: validated.error };

  let imageUrl: string;
  try {
    imageUrl = await uploadImage("banners", validated.buffer, validated.mime);
  } catch {
    return { success: false, error: "Image storage is unavailable right now. Try again in a moment." };
  }
  await prisma.banner.create({
    data: { altAr, altEn, imageUrl, linkUrl: linkUrlRaw || null },
  });
  revalidateLandingPaths();
  return { success: true };
}

export async function deleteBanner(id: string): Promise<LandingActionResult> {
  await requireAdminSession();
  await prisma.landingSectionItem.deleteMany({ where: { refType: "BANNER", refId: id } });
  await prisma.banner.delete({ where: { id } });
  revalidateLandingPaths();
  return { success: true };
}
