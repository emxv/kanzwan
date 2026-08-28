import { NextResponse } from "next/server";
import { getProductById } from "@/lib/catalog";
import { deriveRating } from "@/lib/rating";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) {
    return NextResponse.json({ error: `Product "${id}" not found` }, { status: 404 });
  }

  const { rating, count: reviewCount } = deriveRating(product.id);
  return NextResponse.json({ product: { ...product, rating, reviewCount } });
}
