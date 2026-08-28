import { NextResponse } from "next/server";
import { getAllCategories } from "@/lib/catalog";

export async function GET() {
  const { items: categories, dbUnavailable } = await getAllCategories();
  return NextResponse.json({ categories, count: categories.length, dbUnavailable });
}
