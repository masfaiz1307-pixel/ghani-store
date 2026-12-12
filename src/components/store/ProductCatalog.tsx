"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Category, Product } from "@/types/database";
import { formatIDR } from "@/lib/format";
import AddToCartButton from "@/components/store/AddToCartButton";

interface ProductCatalogProps {
  categories: Category[];
  products: Product[];
}

export default function ProductCatalog({
  categories,
  products,
}: ProductCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "all" || product.category_id === selectedCategory;
      const matchesSearch =
        query === "" ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  return (
    <section id="katalog" className="mt-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-stone-900">
            Katalog Menu Ghani Store
          </h2>
          <p className="text-sm text-stone-500">
            Pilih makanan atau minuman favorit Anda
          </p>
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari menu (contoh: Indomie, Teh Botol)..."
          aria-label="Cari menu"
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm text-stone-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 sm:w-72"
        />
      </div>

      {/* Category Filter Pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
            selectedCategory === "all"
              ? "bg-emerald-700 text-white"
              : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
          }`}
        >
          Semua ({products.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              selectedCategory === cat.id
                ? "bg-emerald-700 text-white"
                : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-stone-700">
            Menu tidak ditemukan.
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const categoryName = product.category_id
              ? categoryMap.get(product.category_id) ?? "Menu"
              : "Menu";
            const isOutOfStock = !product.is_available || product.stock_qty <= 0;
            const isLowStock =
              !isOutOfStock && product.stock_qty <= product.low_stock_threshold;

            return (
              <div
                key={product.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:border-emerald-300 hover:shadow-md"
              >
                <Link href={`/produk/${product.slug}`} className="group block">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      {categoryName}
                    </span>

                    {isOutOfStock ? (
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                        Habis
                      </span>
                    ) : isLowStock ? (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                        Sisa {product.stock_qty}
                      </span>
                    ) : (
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
                        Stok: {product.stock_qty}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-base font-bold text-stone-900 group-hover:text-emerald-700">
                    {product.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-stone-600">
                    {product.description || "Menu favorit dari Ghani Store."}
                  </p>
                </Link>

                <div className="mt-5 space-y-3 border-t border-stone-100 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold text-emerald-700">
                      {formatIDR(product.price_idr)}
                    </span>
                    <Link
                      href={`/produk/${product.slug}`}
                      className="text-xs font-semibold text-stone-500 hover:text-emerald-700"
                    >
                      Detail &rarr;
                    </Link>
                  </div>

                  <AddToCartButton
                    productId={product.id}
                    slug={product.slug}
                    name={product.name}
                    priceIdr={product.price_idr}
                    stockQty={product.stock_qty}
                    isAvailable={product.is_available}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
