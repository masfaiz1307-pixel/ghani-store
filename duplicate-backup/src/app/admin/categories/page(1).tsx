import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminHeader from "@/components/admin/AdminHeader";
import CategoryManager from "@/components/admin/CategoryManager";
import type { Category } from "@/types/database";

async function AdminCategoriesContent() {
  const { profile, email } = await requireAdmin();
  const supabase = await createClient();

  const { data } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });

  const categories = (data ?? []) as Category[];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <AdminHeader
        adminName={profile.full_name}
        email={email}
        activeTab="categories"
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-stone-900">
            Kelola Kategori Produk
          </h1>
          <p className="text-sm text-stone-500">
            Atur kelompok menu yang tampil di halaman pelanggan Ghani Store.
          </p>
        </div>

        <CategoryManager initialCategories={categories} />
      </main>
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
          Memuat kategori...
        </div>
      }
    >
      <AdminCategoriesContent />
    </Suspense>
  );
}
