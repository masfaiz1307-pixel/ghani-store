import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StoreHeader from "@/components/store/StoreHeader";
import AddToCartButton from "@/components/store/AddToCartButton";
import { formatIDR } from "@/lib/format";
import type { Category, Product } from "@/types/database";

interface ProductDetailProps {
  params: Promise<{ slug: string }>;
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: productData } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!productData) {
    notFound();
  }

  const product = productData as Product;

  let categoryName = "Menu";
  if (product.category_id) {
    const { data: categoryData } = await supabase
      .from("categories")
      .select("name")
      .eq("id", product.category_id)
      .maybeSingle();
    if (categoryData) {
      categoryName = (categoryData as Pick<Category, "name">).name;
    }
  }

  const isOutOfStock = !product.is_available || product.stock_qty <= 0;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <StoreHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link
          href="/#katalog"
          className="inline-flex items-center text-sm font-medium text-stone-600 transition hover:text-emerald-700"
        >
          &larr; Kembali ke Katalog
        </Link>

        <div className="mt-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              {categoryName}
            </span>

            {isOutOfStock ? (
              <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                Stok Habis
              </span>
            ) : (
              <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700">
                Tersedia: {product.stock_qty} pcs
              </span>
            )}
          </div>

          <h1 className="mt-4 text-2xl font-bold text-stone-900 sm:text-3xl">
            {product.name}
          </h1>

          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {formatIDR(product.price_idr)}
          </p>

          <div className="mt-6 border-t border-stone-100 pt-5">
            <h2 className="text-sm font-semibold text-stone-800">
              Deskripsi Produk
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              {product.description ||
                "Produk makanan/minuman berkualitas dari Ghani Store."}
            </p>
          </div>

          <div className="mt-8 rounded-xl border border-stone-200 bg-stone-50 p-4">
            <AddToCartButton
              productId={product.id}
              slug={product.slug}
              name={product.name}
              priceIdr={product.price_idr}
              stockQty={product.stock_qty}
              isAvailable={product.is_available}
              showQuantityPicker
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default function ProductDetailPage({ params }: ProductDetailProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
          Memuat detail produk...
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
