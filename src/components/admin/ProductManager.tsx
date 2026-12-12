"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatIDR, slugify } from "@/lib/format";
import type { Category, Product } from "@/types/database";

interface ProductManagerProps {
  initialProducts: Product[];
  categories: Category[];
}

interface ProductFormState {
  name: string;
  categoryId: string;
  priceIdr: string;
  stockQty: string;
  lowStockThreshold: string;
  description: string;
  isAvailable: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  categoryId: "",
  priceIdr: "",
  stockQty: "10",
  lowStockThreshold: "5",
  description: "",
  isAvailable: true,
};

export default function ProductManager({
  initialProducts,
  categories,
}: ProductManagerProps) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>({
    ...EMPTY_FORM,
    categoryId: categories[0]?.id ?? "",
  });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categories]);

  function resetForm() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id ?? "",
    });
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      categoryId: product.category_id ?? "",
      priceIdr: String(product.price_idr),
      stockQty: String(product.stock_qty),
      lowStockThreshold: String(product.low_stock_threshold),
      description: product.description ?? "",
      isAvailable: product.is_available,
    });
    setFeedback(null);
  }

  async function refreshProducts() {
    const supabase = createClient();
    const { data } = await supabase
      .from("products")
      .select("*")
      .order("name", { ascending: true });
    if (data) {
      setProducts(data as Product[]);
    }
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const trimmedName = form.name.trim();
    const price = Number.parseInt(form.priceIdr, 10);
    const stock = Number.parseInt(form.stockQty, 10);
    const threshold = Number.parseInt(form.lowStockThreshold, 10);

    if (!trimmedName) {
      setFeedback({ type: "error", text: "Nama produk wajib diisi." });
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      setFeedback({ type: "error", text: "Harga harus berupa angka >= 0." });
      return;
    }
    if (Number.isNaN(stock) || stock < 0) {
      setFeedback({ type: "error", text: "Stok tidak boleh negatif." });
      return;
    }

    const safeThreshold =
      Number.isNaN(threshold) || threshold < 0 ? 5 : threshold;

    const payload = {
      name: trimmedName,
      slug: slugify(trimmedName),
      category_id: form.categoryId || null,
      price_idr: price,
      stock_qty: stock,
      low_stock_threshold: safeThreshold,
      description: form.description.trim(),
      is_available: form.isAvailable,
    };

    setLoading(true);
    const supabase = createClient();

    if (editingId) {
      const { error } = await supabase
        .from("products")
        .update(payload)
        .eq("id", editingId);

      if (error) {
        setFeedback({
          type: "error",
          text: "Gagal memperbarui produk. Pastikan nama/slug belum dipakai produk lain.",
        });
      } else {
        setFeedback({
          type: "success",
          text: `Produk "${trimmedName}" berhasil diperbarui.`,
        });
        resetForm();
        await refreshProducts();
      }
    } else {
      const { error } = await supabase.from("products").insert(payload);

      if (error) {
        setFeedback({
          type: "error",
          text: "Gagal menambah produk. Pastikan nama produk belum ada.",
        });
      } else {
        setFeedback({
          type: "success",
          text: `Produk "${trimmedName}" berhasil ditambahkan.`,
        });
        resetForm();
        await refreshProducts();
      }
    }

    setLoading(false);
  }

  async function handleToggleAvailability(product: Product) {
    setFeedback(null);
    const supabase = createClient();
    const nextValue = !product.is_available;

    const { error } = await supabase
      .from("products")
      .update({ is_available: nextValue })
      .eq("id", product.id);

    if (error) {
      setFeedback({
        type: "error",
        text: "Gagal mengubah status ketersediaan produk.",
      });
    } else {
      setFeedback({
        type: "success",
        text: `Status "${product.name}" diubah menjadi ${
          nextValue ? "Tersedia" : "Nonaktif"
        }.`,
      });
      await refreshProducts();
    }
  }

  async function handleDelete(product: Product) {
    if (!window.confirm(`Yakin ingin menghapus produk "${product.name}"?`)) {
      return;
    }

    setFeedback(null);
    const supabase = createClient();
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (error) {
      setFeedback({
        type: "error",
        text: "Produk tidak dapat dihapus karena sudah tercatat pada pesanan. Nonaktifkan saja ketersediaannya.",
      });
    } else {
      setFeedback({
        type: "success",
        text: `Produk "${product.name}" berhasil dihapus.`,
      });
      if (editingId === product.id) {
        resetForm();
      }
      await refreshProducts();
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Product Form */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-1">
        <h2 className="text-lg font-bold text-stone-900">
          {editingId ? "Ubah Produk" : "Tambah Produk Baru"}
        </h2>
        <p className="mt-1 text-xs text-stone-500">
          Masukkan detail menu, harga (IDR), dan jumlah stok awal.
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
              htmlFor="prod-name"
              className="block text-sm font-medium text-stone-700"
            >
              Nama Produk
            </label>
            <input
              id="prod-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Indomie Goreng Aceh"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="prod-cat"
              className="block text-sm font-medium text-stone-700"
            >
              Kategori
            </label>
            <select
              id="prod-cat"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            >
              <option value="">Tanpa Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="prod-price"
                className="block text-sm font-medium text-stone-700"
              >
                Harga (IDR)
              </label>
              <input
                id="prod-price"
                type="number"
                min={0}
                required
                value={form.priceIdr}
                onChange={(e) => setForm({ ...form, priceIdr: e.target.value })}
                placeholder="5000"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="prod-stock"
                className="block text-sm font-medium text-stone-700"
              >
                Stok
              </label>
              <input
                id="prod-stock"
                type="number"
                min={0}
                required
                value={form.stockQty}
                onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="prod-threshold"
              className="block text-sm font-medium text-stone-700"
            >
              Batas Peringatan Stok Menipis
            </label>
            <input
              id="prod-threshold"
              type="number"
              min={0}
              value={form.lowStockThreshold}
              onChange={(e) =>
                setForm({ ...form, lowStockThreshold: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="prod-desc"
              className="block text-sm font-medium text-stone-700"
            >
              Deskripsi
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Deskripsi singkat produk..."
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={form.isAvailable}
              onChange={(e) =>
                setForm({ ...form, isAvailable: e.target.checked })
              }
              className="h-4 w-4 rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
            />
            Tampilkan &amp; tersedia untuk dipesan
          </label>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading
                ? "Menyimpan..."
                : editingId
                ? "Simpan Perubahan"
                : "Tambah Produk"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Product Table */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-2">
        <h2 className="text-lg font-bold text-stone-900">
          Daftar Produk ({products.length})
        </h2>

        {products.length === 0 ? (
          <p className="mt-4 text-sm text-stone-500">
            Belum ada produk. Tambahkan produk pertama Anda di sebelah kiri.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                  <th className="py-2.5 pr-4">Produk</th>
                  <th className="py-2.5 pr-4">Harga</th>
                  <th className="py-2.5 pr-4">Stok</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {products.map((product) => {
                  const categoryName = product.category_id
                    ? categoryMap.get(product.category_id) ?? "-"
                    : "-";
                  const isLow =
                    product.stock_qty <= product.low_stock_threshold;

                  return (
                    <tr key={product.id}>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-stone-900">
                          {product.name}
                        </p>
                        <p className="text-xs text-stone-500">{categoryName}</p>
                      </td>
                      <td className="py-3 pr-4 font-medium text-emerald-700">
                        {formatIDR(product.price_idr)}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                            product.stock_qty === 0
                              ? "bg-red-50 text-red-700"
                              : isLow
                              ? "bg-amber-50 text-amber-700"
                              : "bg-stone-100 text-stone-700"
                          }`}
                        >
                          {product.stock_qty} pcs
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => handleToggleAvailability(product)}
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${
                            product.is_available
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-stone-200 text-stone-600 hover:bg-stone-300"
                          }`}
                        >
                          {product.is_available ? "Tersedia" : "Nonaktif"}
                        </button>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(product)}
                            className="rounded-md border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                          >
                            Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            Hapus
                          </button>
                        </div>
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
  );
}
