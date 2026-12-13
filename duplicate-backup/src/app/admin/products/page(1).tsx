import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminHeader from "@/components/admin/AdminHeader";
import ProductManager from "@/components/admin/ProductManager";
import type { Category, Product } from "@/types/database";

async function AdminProductsContent() {
  const { profile, email } = await requireAdmin();
  const supabase = await createClient();

  const [productsRes, categoriesRes] = await Promise.all([
    supabase.from("products").select("*").order("name", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true }),
  ]);

  const products = (productsRes.data ?? []) as Product[];
  const categories = (categoriesRes.data ?? []) as Category[];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <AdminHeader
        adminName={profile.full_name}
        email={email}
        activeTab="products"
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-stone-900">
            Kelola Produk &amp; Menu
          </h1>
          <p className="text-sm text-stone-500">
            Tambah menu baru, perbarui harga (IDR), ubah stok, atau nonaktifkan
            produk.
          </p>
        </div>

        <ProductManager
          initialProducts={products}
          categories={categories}
        />
      </main>
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
          Memuat daftar produk...
        </div>
      }
    >
      <AdminProductsContent />
    </Suspense>
  );
}
