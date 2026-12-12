"use client";

import Link from "next/link";
import StoreHeader from "@/components/store/StoreHeader";
import { useCart } from "@/components/store/CartProvider";
import { formatIDR } from "@/lib/format";

export default function CartPage() {
  const { items, totalItems, totalPriceIdr, updateQuantity, removeItem, clearCart } =
    useCart();

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <StoreHeader />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-stone-900">
              Keranjang Belanja
            </h1>
            <p className="text-sm text-stone-500">
              {totalItems} item dipilih dari Ghani Store
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
            >
              Kosongkan
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
            <p className="text-base font-semibold text-stone-800">
              Keranjang Anda masih kosong
            </p>
            <p className="mt-1 text-sm text-stone-500">
              Yuk pilih Indomie, Teh Botol, Roti Aoka, atau Air Mineral dulu!
            </p>
            <Link
              href="/#katalog"
              className="mt-5 inline-block rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              Lihat Menu Ghani Store
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {/* Cart Items */}
            <div className="space-y-3 lg:col-span-2">
              {items.map((item) => (
                <div
                  key={item.productId}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <Link
                      href={`/produk/${item.slug}`}
                      className="font-bold text-stone-900 hover:text-emerald-700"
                    >
                      {item.name}
                    </Link>
                    <p className="text-sm text-stone-500">
                      {formatIDR(item.priceIdr)} / pcs
                    </p>
                    <p className="mt-0.5 text-xs text-stone-400">
                      Stok tersedia: {item.stockQty}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="inline-flex items-center rounded-lg border border-stone-300 bg-stone-50">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.productId, item.quantity - 1)
                        }
                        className="px-3 py-1 text-sm font-bold text-stone-700 hover:bg-stone-200"
                        aria-label={`Kurangi ${item.name}`}
                      >
                        -
                      </button>
                      <span className="min-w-8 text-center text-sm font-semibold text-stone-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.productId, item.quantity + 1)
                        }
                        disabled={item.quantity >= item.stockQty}
                        className="px-3 py-1 text-sm font-bold text-stone-700 hover:bg-stone-200 disabled:opacity-40"
                        aria-label={`Tambah ${item.name}`}
                      >
                        +
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-emerald-700">
                        {formatIDR(item.priceIdr * item.quantity)}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="mt-0.5 text-xs font-medium text-red-600 hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="h-fit rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
              <h2 className="text-lg font-bold text-stone-900">
                Ringkasan Belanja
              </h2>
              <div className="mt-4 space-y-2 border-b border-stone-100 pb-4 text-sm">
                <div className="flex justify-between text-stone-600">
                  <span>Total Item</span>
                  <span>{totalItems} pcs</span>
                </div>
                <div className="flex justify-between font-bold text-stone-900">
                  <span>Subtotal</span>
                  <span className="text-emerald-700">
                    {formatIDR(totalPriceIdr)}
                  </span>
                </div>
              </div>

              <p className="mt-3 text-xs text-stone-500">
                Biaya antar (jika memilih Delivery) akan dihitung di halaman
                Checkout.
              </p>

              <Link
                href="/checkout"
                className="mt-5 block w-full rounded-xl bg-emerald-700 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                Lanjut ke Checkout &rarr;
              </Link>

              <Link
                href="/#katalog"
                className="mt-2 block w-full rounded-xl border border-stone-200 px-4 py-2.5 text-center text-sm font-medium text-stone-700 transition hover:bg-stone-100"
              >
                + Tambah Menu Lain
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
