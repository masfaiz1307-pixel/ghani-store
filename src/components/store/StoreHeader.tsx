"use client";

import Link from "next/link";
import { useCart } from "@/components/store/CartProvider";

interface StoreHeaderProps {
  storeName?: string;
  tagline?: string;
  isStoreOpen?: boolean;
}

export default function StoreHeader({
  storeName = "Ghani Store",
  tagline = "Makanan & Minuman Praktis",
  isStoreOpen = true,
}: StoreHeaderProps) {
  const { totalItems } = useCart();

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold tracking-tight text-emerald-700">
                {storeName}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  isStoreOpen
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {isStoreOpen ? "Buka" : "Tutup"}
              </span>
            </div>
            <p className="hidden text-xs text-stone-500 sm:block">{tagline}</p>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/#katalog"
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
          >
            Menu
          </Link>
          <Link
            href="/pesanan"
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
          >
            Cek Pesanan
          </Link>
          <Link
            href="/keranjang"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            <span>Keranjang</span>
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-xs">
              {totalItems}
            </span>
          </Link>
          <Link
            href="/admin"
            className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
          >
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
