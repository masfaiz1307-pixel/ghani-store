"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/store/CartProvider";

interface AddToCartButtonProps {
  productId: string;
  slug: string;
  name: string;
  priceIdr: number;
  stockQty: number;
  isAvailable: boolean;
  showQuantityPicker?: boolean;
}

export default function AddToCartButton({
  productId,
  slug,
  name,
  priceIdr,
  stockQty,
  isAvailable,
  showQuantityPicker = false,
}: AddToCartButtonProps) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const isDisabled = !isAvailable || stockQty <= 0;

  function handleAdd() {
    if (isDisabled) return;
    addItem({ productId, slug, name, priceIdr, stockQty }, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  if (isDisabled) {
    return (
      <button
        type="button"
        disabled
        className="w-full cursor-not-allowed rounded-xl bg-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-500"
      >
        Stok Habis
      </button>
    );
  }

  return (
    <div className="space-y-3">
      {showQuantityPicker && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-stone-700">Jumlah:</span>
          <div className="inline-flex items-center rounded-lg border border-stone-300 bg-white">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="px-3 py-1.5 text-sm font-bold text-stone-700 hover:bg-stone-100"
              aria-label="Kurangi jumlah"
            >
              -
            </button>
            <span className="min-w-8 text-center text-sm font-semibold text-stone-900">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(stockQty, q + 1))}
              className="px-3 py-1.5 text-sm font-bold text-stone-700 hover:bg-stone-100"
              aria-label="Tambah jumlah"
            >
              +
            </button>
          </div>
          <span className="text-xs text-stone-500">Maks. {stockQty}</span>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={handleAdd}
          className="flex-1 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
        >
          {added ? "Ditambahkan ke Keranjang!" : "+ Tambah ke Keranjang"}
        </button>

        {added && showQuantityPicker && (
          <Link
            href="/keranjang"
            className="rounded-xl border border-emerald-700 px-4 py-2.5 text-center text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
          >
            Lihat Keranjang &rarr;
          </Link>
        )}
      </div>
    </div>
  );
}
