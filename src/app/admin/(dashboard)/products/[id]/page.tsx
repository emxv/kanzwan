import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";
import { isStaticId, type CatalogProduct } from "@/lib/catalog-types";
import { getProductById } from "@/lib/catalog";
import { ProductForm } from "@/components/admin/product-form";
import { updateProduct } from "@/lib/admin-product-actions";

export const metadata: Metadata = { title: "Edit Product" };

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (isStaticId(id)) {
    const product = await getProductById(id);
    if (!product) notFound();
    return <StaticProductView product={product} />;
  }

  const [product, categories] = await withTimeout(() =>
    Promise.all([
      prisma.product.findUnique({ where: { id } }),
      prisma.category.findMany({ orderBy: { nameEn: "asc" } }),
    ]),
  );
  if (!product) notFound();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Edit product</h1>
      <ProductForm
        action={updateProduct.bind(null, id)}
        categories={categories}
        initial={{
          nameAr: product.nameAr,
          nameEn: product.nameEn,
          descriptionAr: product.descriptionAr,
          descriptionEn: product.descriptionEn,
          priceBeforeSar: product.priceBeforeSar.toString(),
          priceAfterSar: product.priceAfterSar?.toString() ?? null,
          quantity: product.quantity,
          stockOverride: product.stockOverride,
          paymentOutcome: product.paymentOutcome,
          categoryId: product.categoryId,
          images: product.images,
        }}
        redirectTo="/admin/products"
      />
    </div>
  );
}

function StaticProductView({ product }: { product: CatalogProduct }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{product.nameEn}</h1>
        <span className="rounded-full bg-border px-2 py-0.5 text-xs font-medium">Default</span>
      </div>
      <p className="mb-4 text-sm text-muted">
        This is one of the hardcoded default products shipped with the repo. It is not a database
        row, so it cannot be edited or deleted here.
      </p>

      <div className="mb-4 flex flex-wrap gap-2">
        {product.images.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={`${src}-${i}`} src={src} alt="" className="h-32 w-32 rounded border border-border object-cover" />
        ))}
      </div>

      <dl className="grid max-w-lg grid-cols-2 gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted">Arabic name</dt>
        <dd dir="rtl">{product.nameAr}</dd>
        <dt className="text-muted">English name</dt>
        <dd>{product.nameEn}</dd>
        <dt className="text-muted">Price before</dt>
        <dd>SAR {product.priceBeforeSar}</dd>
        <dt className="text-muted">Price after</dt>
        <dd>{product.priceAfterSar != null ? `SAR ${product.priceAfterSar}` : "—"}</dd>
        <dt className="text-muted">Quantity</dt>
        <dd>{product.quantity}</dd>
        <dt className="text-muted">Stock status</dt>
        <dd>{product.stockStatus}</dd>
        <dt className="text-muted">Payment outcome</dt>
        <dd>{product.paymentOutcome}</dd>
      </dl>

      <p className="mt-6 text-sm">
        <Link href="/admin/products" className="text-brand hover:underline">
          Back to products
        </Link>
      </p>
    </div>
  );
}
