"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatIDR } from "@/lib/format";
import { ORDER_STATUS_META } from "@/lib/order-status";
import type { Order, OrderItem, OrderStatus } from "@/types/database";

export interface OrderWithItems extends Order {
  order_items: OrderItem[];
}

interface OrderManagerProps {
  initialOrders: OrderWithItems[];
  adminId: string;
}

const FILTER_TABS: { key: "all" | OrderStatus; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "pending", label: "Menunggu" },
  { key: "confirmed", label: "Dikonfirmasi" },
  { key: "preparing", label: "Disiapkan" },
  { key: "ready", label: "Siap" },
  { key: "completed", label: "Selesai" },
  { key: "rejected", label: "Ditolak" },
];

function toWhatsAppUrl(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits;
  return `https://wa.me/${normalized}`;
}

export default function OrderManager({
  initialOrders,
  adminId,
}: OrderManagerProps) {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders);
  const [activeFilter, setActiveFilter] = useState<"all" | OrderStatus>("all");
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filteredOrders = useMemo(() => {
    if (activeFilter === "all") return orders;
    return orders.filter((o) => o.status === activeFilter);
  }, [orders, activeFilter]);

  async function refreshOrders() {
    const supabase = createClient();
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });
    if (data) {
      setOrders(data as OrderWithItems[]);
    }
    router.refresh();
  }

  async function handleConfirmOrder(order: OrderWithItems) {
    setBusyOrderId(order.id);
    setFeedback(null);

    const supabase = createClient();
    const { error } = await supabase.rpc("confirm_order_and_deduct_stock", {
      p_order_id: order.id,
      p_admin_id: adminId,
    });

    if (error) {
      setFeedback({
        type: "error",
        text: error.message || "Gagal mengonfirmasi pesanan.",
      });
    } else {
      setFeedback({
        type: "success",
        text: `Pesanan ${order.order_code} dikonfirmasi dan stok otomatis dikurangi.`,
      });
      await refreshOrders();
    }
    setBusyOrderId(null);
  }

  async function handleUpdateStatus(
    order: OrderWithItems,
    nextStatus: OrderStatus,
    successText: string
  ) {
    setBusyOrderId(order.id);
    setFeedback(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("orders")
      .update({ status: nextStatus })
      .eq("id", order.id);

    if (error) {
      setFeedback({
        type: "error",
        text: `Gagal mengubah status pesanan ${order.order_code}.`,
      });
    } else {
      setFeedback({ type: "success", text: successText });
      await refreshOrders();
    }
    setBusyOrderId(null);
  }

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          role="alert"
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveFilter(tab.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeFilter === tab.key
                ? "bg-emerald-700 text-white"
                : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
          Belum ada pesanan pada kategori ini.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const isBusy = busyOrderId === order.id;

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-stone-900">
                        {order.order_code}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {new Date(order.created_at).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>

                  <p className="text-lg font-bold text-emerald-700">
                    {formatIDR(order.total_amount_idr)}
                  </p>
                </div>

                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <div className="space-y-1 text-sm">
                    <p>
                      <span className="text-stone-500">Pemesan:</span>{" "}
                      <span className="font-semibold text-stone-900">
                        {order.customer_name}
                      </span>
                    </p>
                    <p>
                      <span className="text-stone-500">WhatsApp:</span>{" "}
                      <a
                        href={toWhatsAppUrl(order.customer_whatsapp)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-emerald-700 hover:underline"
                      >
                        {order.customer_whatsapp} &rarr;
                      </a>
                    </p>
                    <p>
                      <span className="text-stone-500">Metode:</span>{" "}
                      <span className="font-medium text-stone-800">
                        {order.fulfillment_type === "pickup"
                          ? "Ambil di Toko"
                          : "Antar (Delivery)"}
                      </span>
                    </p>
                    {order.delivery_address && (
                      <p className="text-xs text-stone-600">
                        Alamat: {order.delivery_address}
                      </p>
                    )}
                    {order.notes && (
                      <p className="text-xs text-stone-600">
                        Catatan: {order.notes}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase text-stone-500">
                      Item Pesanan
                    </p>
                    <ul className="mt-1 space-y-1 text-sm">
                      {order.order_items.map((item) => (
                        <li
                          key={item.id}
                          className="flex justify-between text-stone-700"
                        >
                          <span>
                            {item.product_name_snapshot} &times; {item.quantity}
                          </span>
                          <span className="font-medium">
                            {formatIDR(item.subtotal_idr)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                  {order.status === "pending" && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleConfirmOrder(order)}
                        className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                      >
                        {isBusy
                          ? "Memproses..."
                          : "Terima & Kurangi Stok"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleUpdateStatus(
                            order,
                            "rejected",
                            `Pesanan ${order.order_code} ditolak.`
                          )
                        }
                        className="rounded-lg border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                      >
                        Tolak Pesanan
                      </button>
                    </>
                  )}

                  {order.status === "confirmed" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleUpdateStatus(
                          order,
                          "preparing",
                          `Pesanan ${order.order_code} sedang disiapkan.`
                        )
                      }
                      className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                    >
                      Mulai Siapkan
                    </button>
                  )}

                  {order.status === "preparing" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleUpdateStatus(
                          order,
                          "ready",
                          `Pesanan ${order.order_code} siap diambil/diantar.`
                        )
                      }
                      className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      Tandai Siap Diambil / Diantar
                    </button>
                  )}

                  {order.status === "ready" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleUpdateStatus(
                          order,
                          "completed",
                          `Pesanan ${order.order_code} selesai!`
                        )
                      }
                      className="rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60"
                    >
                      Selesaikan Pesanan
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
