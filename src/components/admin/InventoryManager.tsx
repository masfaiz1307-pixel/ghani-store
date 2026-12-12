"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { InventoryTransaction, Product } from "@/types/database";

interface InventoryManagerProps {
  initialProducts: Product[];
  initialTransactions: InventoryTransaction[];
  adminId: string;
}

export default function InventoryManager({
  initialProducts,
  initialTransactions,
  adminId,
}: InventoryManagerProps) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [transactions, setTransactions] =
    useState<InventoryTransaction[]>(initialTransactions);

  const [productId, setProductId] = useState(initialProducts[0]?.id ?? "");
  const [transactionType, setTransactionType] = useState<
    "stock_in" | "stock_out"
  >("stock_in");
  const [quantity, setQuantity] = useState("10");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const productNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      map.set(p.id, p.name);
    }
    return map;
  }, [products]);

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock_qty <= p.low_stock_threshold),
    [products]
  );

  async function refreshInventory() {
    const supabase = createClient();
    const [prodRes, txRes] = await Promise.all([
      supabase.from("products").select("*").order("name", { ascending: true }),
      supabase
        .from("inventory_transactions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (prodRes.data) setProducts(prodRes.data as Product[]);
    if (txRes.data) setTransactions(txRes.data as InventoryTransaction[]);
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const qty = Number.parseInt(quantity, 10);
    if (!productId) {
      setFeedback({ type: "error", text: "Pilih produk terlebih dahulu." });
      return;
    }
    if (Number.isNaN(qty) || qty <= 0) {
      setFeedback({ type: "error", text: "Jumlah harus lebih dari 0." });
      return;
    }

    setLoading(true);
    const supabase = createClient();

    const { error } = await supabase.rpc("adjust_product_stock", {
      p_product_id: productId,
      p_transaction_type: transactionType,
      p_quantity: qty,
      p_notes:
        notes.trim() ||
        (transactionType === "stock_in"
          ? "Penambahan stok manual"
          : "Pengurangan stok manual"),
      p_admin_id: adminId,
    });

    if (error) {
      setFeedback({
        type: "error",
        text: error.message || "Gagal memperbarui stok.",
      });
    } else {
      const name = productNameMap.get(productId) ?? "Produk";
      setFeedback({
        type: "success",
        text: `Stok "${name}" berhasil diperbarui.`,
      });
      setNotes("");
      await refreshInventory();
    }
    setLoading(false);
  }

  return (
    <div className="space-y-6">
      {/* Low Stock Alerts */}
      {lowStockProducts.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="text-sm font-bold text-amber-900">
            Peringatan Stok Menipis ({lowStockProducts.length} Produk)
          </h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {lowStockProducts.map((p) => (
              <span
                key={p.id}
                className="rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-semibold text-amber-900"
              >
                {p.name}: {p.stock_qty} pcs
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Stock Adjustment Form */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-1">
          <h2 className="text-lg font-bold text-stone-900">
            Catat Stok Masuk / Keluar
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Setiap perubahan stok tercatat otomatis di riwayat inventaris.
          </p>

          {feedback && (
            <div
              role="alert"
              className={`mt-4 rounded-lg border px-3.5 py-2.5 text-sm ${
                feedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="inv-product"
                className="block text-sm font-medium text-stone-700"
              >
                Produk
              </label>
              <select
                id="inv-product"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stok: {p.stock_qty})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-sm font-medium text-stone-700">
                Jenis Transaksi
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTransactionType("stock_in")}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    transactionType === "stock_in"
                      ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                      : "border-stone-200 bg-white text-stone-700"
                  }`}
                >
                  + Stok Masuk
                </button>
                <button
                  type="button"
                  onClick={() => setTransactionType("stock_out")}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    transactionType === "stock_out"
                      ? "border-red-600 bg-red-50 text-red-800"
                      : "border-stone-200 bg-white text-stone-700"
                  }`}
                >
                  - Stok Keluar
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="inv-qty"
                className="block text-sm font-medium text-stone-700"
              >
                Jumlah (pcs)
              </label>
              <input
                id="inv-qty"
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="inv-notes"
                className="block text-sm font-medium text-stone-700"
              >
                Catatan
              </label>
              <input
                id="inv-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Restock mingguan"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading ? "Menyimpan..." : "Simpan Perubahan Stok"}
            </button>
          </form>
        </div>

        {/* Inventory History Table */}
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h2 className="text-lg font-bold text-stone-900">
            Riwayat Pergerakan Stok (50 Terbaru)
          </h2>

          {transactions.length === 0 ? (
            <p className="mt-4 text-sm text-stone-500">
              Belum ada transaksi stok tercatat.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                    <th className="py-2.5 pr-4">Waktu</th>
                    <th className="py-2.5 pr-4">Produk</th>
                    <th className="py-2.5 pr-4">Tipe</th>
                    <th className="py-2.5 pr-4">Perubahan</th>
                    <th className="py-2.5">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {transactions.map((tx) => {
                    const isIn = tx.transaction_type === "stock_in";
                    return (
                      <tr key={tx.id}>
                        <td className="py-3 pr-4 text-xs text-stone-500">
                          {new Date(tx.created_at).toLocaleString("id-ID", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-stone-900">
                          {productNameMap.get(tx.product_id) ?? "Produk"}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              isIn
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {isIn ? "Masuk" : "Keluar"}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-stone-700">
                          {tx.stock_before} &rarr;{" "}
                          <span className="font-bold">{tx.stock_after}</span> (
                          {tx.quantity_change > 0
                            ? `+${tx.quantity_change}`
                            : tx.quantity_change}
                          )
                        </td>
                        <td className="py-3 text-xs text-stone-600">
                          {tx.notes || "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
