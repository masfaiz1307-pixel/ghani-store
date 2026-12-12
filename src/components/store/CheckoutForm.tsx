"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/components/store/CartProvider";
import { createClient } from "@/lib/supabase/client";
import { formatIDR } from "@/lib/format";
import type { FulfillmentType } from "@/types/database";

interface CheckoutFormProps {
  deliveryFeeIdr: number;
  isStoreOpen: boolean;
}

export default function CheckoutForm({
  deliveryFeeIdr,
  isStoreOpen,
}: CheckoutFormProps) {
  const router = useRouter();
  const { items, totalPriceIdr, clearCart } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [fulfillmentType, setFulfillmentType] =
    useState<FulfillmentType>("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const activeDeliveryFee =
    fulfillmentType === "delivery" ? deliveryFeeIdr : 0;
  const grandTotal = totalPriceIdr + activeDeliveryFee;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage("");

    if (!isStoreOpen) {
      setErrorMessage("Maaf, Ghani Store sedang tutup sementara.");
      return;
    }

    if (items.length === 0) {
      setErrorMessage("Keranjang belanja Anda masih kosong.");
      return;
    }

    if (fulfillmentType === "delivery" && !deliveryAddress.trim()) {
      setErrorMessage("Alamat pengiriman wajib diisi jika memilih Antar (Delivery).");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const payloadItems = items.map((item) => ({
        product_id: item.productId,
        quantity: item.quantity,
      }));

      const { data, error } = await supabase.rpc("create_customer_order", {
        p_customer_name: customerName.trim(),
        p_customer_whatsapp: customerWhatsapp.trim(),
        p_fulfillment_type: fulfillmentType,
        p_delivery_address:
          fulfillmentType === "delivery" ? deliveryAddress.trim() : "",
        p_notes: notes.trim(),
        p_items: payloadItems,
      });

      if (error || !data) {
        setErrorMessage(
          error?.message || "Gagal mengirim pesanan. Silakan periksa data Anda."
        );
        setLoading(false);
        return;
      }

      const result = data as { order_code: string };
      clearCart();
      router.push(`/pesanan?kode=${encodeURIComponent(result.order_code)}&baru=1`);
    } catch {
      setErrorMessage("Terjadi kesalahan koneksi. Silakan coba lagi.");
      setLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
        <p className="text-base font-semibold text-stone-800">
          Keranjang belanja Anda kosong
        </p>
        <p className="mt-1 text-sm text-stone-500">
          Pilih menu terlebih dahulu sebelum melakukan checkout.
        </p>
        <Link
          href="/#katalog"
          className="mt-5 inline-block rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
        >
          Lihat Menu Ghani Store
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-3">
      {/* Checkout Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs lg:col-span-2"
      >
        <h2 className="text-lg font-bold text-stone-900">Data Pemesan</h2>

        {!isStoreOpen && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            Toko sedang tutup sementara. Pemesanan belum dapat diproses.
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        <div>
          <label
            htmlFor="customer-name"
            className="block text-sm font-medium text-stone-700"
          >
            Nama Lengkap
          </label>
          <input
            id="customer-name"
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Contoh: Budi Santoso"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <label
            htmlFor="customer-wa"
            className="block text-sm font-medium text-stone-700"
          >
            Nomor WhatsApp
          </label>
          <input
            id="customer-wa"
            type="tel"
            required
            value={customerWhatsapp}
            onChange={(e) => setCustomerWhatsapp(e.target.value)}
            placeholder="Contoh: 081234567890"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <span className="block text-sm font-medium text-stone-700">
            Metode Pengambilan
          </span>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFulfillmentType("pickup")}
              className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                fulfillmentType === "pickup"
                  ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              <p className="font-semibold">Ambil di Toko</p>
              <p className="text-xs text-stone-500">Gratis ongkir</p>
            </button>

            <button
              type="button"
              onClick={() => setFulfillmentType("delivery")}
              className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                fulfillmentType === "delivery"
                  ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              <p className="font-semibold">Antar (Delivery)</p>
              <p className="text-xs text-stone-500">
                {deliveryFeeIdr > 0
                  ? `+ ${formatIDR(deliveryFeeIdr)}`
                  : "Gratis ongkir"}
              </p>
            </button>
          </div>
        </div>

        {fulfillmentType === "delivery" && (
          <div>
            <label
              htmlFor="delivery-address"
              className="block text-sm font-medium text-stone-700"
            >
              Alamat Pengiriman
            </label>
            <textarea
              id="delivery-address"
              rows={2}
              required
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Tuliskan alamat lengkap atau patokan..."
              className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="order-notes"
            className="block text-sm font-medium text-stone-700"
          >
            Catatan Tambahan (Opsional)
          </label>
          <input
            id="order-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Teh botol dingin, Indomie pedas..."
            className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !isStoreOpen}
          className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Mengirim Pesanan..." : `Kirim Pesanan (${formatIDR(grandTotal)})`}
        </button>
      </form>

      {/* Order Summary */}
      <div className="h-fit rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
        <h2 className="text-lg font-bold text-stone-900">Ringkasan Pesanan</h2>
        <ul className="mt-4 divide-y divide-stone-100 text-sm">
          {items.map((item) => (
            <li key={item.productId} className="flex justify-between py-2.5">
              <div>
                <p className="font-medium text-stone-900">{item.name}</p>
                <p className="text-xs text-stone-500">
                  {item.quantity} x {formatIDR(item.priceIdr)}
                </p>
              </div>
              <span className="font-semibold text-stone-800">
                {formatIDR(item.priceIdr * item.quantity)}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-4 space-y-2 border-t border-stone-200 pt-4 text-sm">
          <div className="flex justify-between text-stone-600">
            <span>Subtotal Menu</span>
            <span>{formatIDR(totalPriceIdr)}</span>
          </div>
          <div className="flex justify-between text-stone-600">
            <span>Biaya Antar</span>
            <span>{formatIDR(activeDeliveryFee)}</span>
          </div>
          <div className="flex justify-between border-t border-stone-100 pt-2 text-base font-bold text-stone-900">
            <span>Total Bayar</span>
            <span className="text-emerald-700">{formatIDR(grandTotal)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
