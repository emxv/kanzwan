import { NextResponse } from "next/server";
import { getCategoryById } from "@/lib/catalog";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const category = await getCategoryById(id);

  if (!category) {
    return NextResponse.json({ error: `Category "${id}" not found` }, { status: 404 });
  }

  return NextResponse.json({ category });
}
