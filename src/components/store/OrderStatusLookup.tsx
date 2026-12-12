"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { formatIDR } from "@/lib/format";
import { ORDER_STATUS_META } from "@/lib/order-status";
import type { FulfillmentType, OrderStatus } from "@/types/database";

interface OrderStatusResult {
  order_code: string;
  customer_name: string;
  fulfillment_type: FulfillmentType;
  status: OrderStatus;
  total_amount_idr: number;
  notes: string;
  created_at: string;
  items: {
    product_name: string;
    unit_price_idr: number;
    quantity: number;
    subtotal_idr: number;
  }[];
}

export default function OrderStatusLookup() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("kode") ?? "";
  const isNewOrder = searchParams.get("baru") === "1";

  const [codeInput, setCodeInput] = useState(initialCode);
  const [order, setOrder] = useState<OrderStatusResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchOrder = useCallback(async (code: string) => {
    const trimmed = code.trim();
    if (!trimmed) return;

    setLoading(true);
    setErrorMessage("");
    setSearched(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("get_order_status", {
        p_order_code: trimmed,
      });

      if (error) {
        setErrorMessage("Gagal mengambil data pesanan. Coba lagi.");
        setOrder(null);
      } else {
        setOrder((data as OrderStatusResult | null) ?? null);
      }
    } catch {
      setErrorMessage("Terjadi kesalahan koneksi.");
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialCode.trim()) return;
    let cancelled = false;

    const supabase = createClient();
    supabase
      .rpc("get_order_status", { p_order_code: initialCode.trim() })
      .then(({ data, error }) => {
        if (cancelled) return;
        setSearched(true);
        if (error) {
          setErrorMessage("Gagal mengambil data pesanan. Coba lagi.");
          setOrder(null);
        } else {
          setOrder((data as OrderStatusResult | null) ?? null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialCode]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void fetchOrder(codeInput);
  }

  const statusMeta = order ? ORDER_STATUS_META[order.status] : null;

  return (
    <div className="space-y-6">
      {isNewOrder && order && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-sm font-bold text-emerald-900">
            Pesanan Berhasil Dikirim!
          </p>
          <p className="mt-1 text-sm text-emerald-800">
            Simpan kode pesanan Anda:{" "}
            <span className="font-mono font-bold">{order.order_code}</span>{" "}
            untuk mengecek status pesanan kapan saja.
          </p>
        </div>
      )}

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:flex-row"
      >
        <input
          type="text"
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          placeholder="Masukkan kode pesanan (contoh: GS-20261212-1234)"
          required
          className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
        >
          {loading ? "Mencari..." : "Cek Status"}
        </button>
      </form>

      {errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      {searched && !loading && !order && !errorMessage && (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="font-semibold text-stone-800">
            Pesanan tidak ditemukan
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Periksa kembali kode pesanan Anda (contoh: GS-20261212-1234).
          </p>
        </div>
      )}

      {order && statusMeta && (
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
            <div>
              <p className="text-xs font-medium uppercase text-stone-500">
                Kode Pesanan
              </p>
              <h2 className="font-mono text-xl font-bold text-stone-900">
                {order.order_code}
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                Pemesan: <span className="font-semibold">{order.customer_name}</span>{" "}
                &bull;{" "}
                {order.fulfillment_type === "pickup"
                  ? "Ambil di Toko"
                  : "Antar (Delivery)"}
              </p>
            </div>

            <div className="flex flex-col items-end gap-2">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
              <button
                type="button"
                onClick={() => fetchOrder(order.order_code)}
                disabled={loading}
                className="text-xs font-medium text-emerald-700 hover:underline"
              >
                Segarkan Status
              </button>
            </div>
          </div>

          <p className="mt-4 text-sm text-stone-600">{statusMeta.description}</p>

          <div className="mt-5">
            <h3 className="text-sm font-semibold text-stone-800">
              Rincian Item
            </h3>
            <ul className="mt-2 divide-y divide-stone-100 text-sm">
              {order.items.map((item, idx) => (
                <li
                  key={`${item.product_name}-${idx}`}
                  className="flex justify-between py-2"
                >
                  <span className="text-stone-700">
                    {item.product_name} &times; {item.quantity}
                  </span>
                  <span className="font-medium text-stone-900">
                    {formatIDR(item.subtotal_idr)}
                  </span>
                </li>
              ))}
            </ul>

            {order.notes && (
              <p className="mt-3 rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-600">
                Catatan: {order.notes}
              </p>
            )}

            <div className="mt-4 flex justify-between border-t border-stone-200 pt-3 text-base font-bold text-stone-900">
              <span>Total Pembayaran</span>
              <span className="text-emerald-700">
                {formatIDR(order.total_amount_idr)}
              </span>
            </div>
          </div>

          <div className="mt-6">
            <Link
              href="/#katalog"
              className="text-sm font-semibold text-emerald-700 hover:underline"
            >
              &larr; Kembali ke Menu Ghani Store
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
