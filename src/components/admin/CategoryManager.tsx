"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/format";
import type { Category } from "@/types/database";

interface CategoryManagerProps {
  initialCategories: Category[];
}

export default function CategoryManager({
  initialCategories,
}: CategoryManagerProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function resetForm() {
    setEditingId(null);
    setName("");
    setSortOrder(String(categories.length + 1));
  }

  function startEdit(category: Category) {
    setEditingId(category.id);
    setName(category.name);
    setSortOrder(String(category.sort_order));
    setFeedback(null);
  }

  async function refreshCategories() {
    const supabase = createClient();
    const { data } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (data) {
      setCategories(data as Category[]);
    }
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFeedback({ type: "error", text: "Nama kategori wajib diisi." });
      return;
    }

    const parsedOrder = Number.parseInt(sortOrder, 10);
    const safeOrder = Number.isNaN(parsedOrder) ? 0 : parsedOrder;
    const slug = slugify(trimmedName);

    setLoading(true);
    const supabase = createClient();

    if (editingId) {
      const { error } = await supabase
        .from("categories")
        .update({ name: trimmedName, slug, sort_order: safeOrder })
        .eq("id", editingId);

      if (error) {
        setFeedback({
          type: "error",
          text: "Gagal memperbarui kategori. Pastikan nama belum digunakan.",
        });
      } else {
        setFeedback({
          type: "success",
          text: `Kategori "${trimmedName}" berhasil diperbarui.`,
        });
        resetForm();
        await refreshCategories();
      }
    } else {
      const { error } = await supabase
        .from("categories")
        .insert({ name: trimmedName, slug, sort_order: safeOrder });

      if (error) {
        setFeedback({
          type: "error",
          text: "Gagal menambah kategori. Pastikan nama belum ada.",
        });
      } else {
        setFeedback({
          type: "success",
          text: `Kategori "${trimmedName}" berhasil ditambahkan.`,
        });
        resetForm();
        await refreshCategories();
      }
    }

    setLoading(false);
  }

  async function handleDelete(category: Category) {
    if (
      !window.confirm(
        `Hapus kategori "${category.name}"? Produk dalam kategori ini tetap tersimpan.`
      )
    ) {
      return;
    }

    setFeedback(null);
    const supabase = createClient();
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", category.id);

    if (error) {
      setFeedback({ type: "error", text: "Gagal menghapus kategori." });
    } else {
      setFeedback({
        type: "success",
        text: `Kategori "${category.name}" berhasil dihapus.`,
      });
      if (editingId === category.id) {
        resetForm();
      }
      await refreshCategories();
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Form */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-1">
        <h2 className="text-lg font-bold text-stone-900">
          {editingId ? "Ubah Kategori" : "Tambah Kategori"}
        </h2>
        <p className="mt-1 text-xs text-stone-500">
          Kelompokkan menu seperti Makanan, Minuman, atau Roti &amp; Camilan.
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="cat-name"
              className="block text-sm font-medium text-stone-700"
            >
              Nama Kategori
            </label>
            <input
              id="cat-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Minuman Dingin"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="cat-order"
              className="block text-sm font-medium text-stone-700"
            >
              Urutan Tampil
            </label>
            <input
              id="cat-order"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading
                ? "Menyimpan..."
                : editingId
                ? "Simpan Perubahan"
                : "Tambah Kategori"}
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

      {/* Category List */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-2">
        <h2 className="text-lg font-bold text-stone-900">
          Daftar Kategori ({categories.length})
        </h2>

        {categories.length === 0 ? (
          <p className="mt-4 text-sm text-stone-500">
            Belum ada kategori. Tambahkan kategori pertama di sebelah kiri.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                  <th className="py-2.5 pr-4">Urutan</th>
                  <th className="py-2.5 pr-4">Nama</th>
                  <th className="py-2.5 pr-4">Slug</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td className="py-3 pr-4 text-stone-600">
                      {cat.sort_order}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-stone-900">
                      {cat.name}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-stone-500">
                      {cat.slug}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(cat)}
                          className="rounded-md border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                        >
                          Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
