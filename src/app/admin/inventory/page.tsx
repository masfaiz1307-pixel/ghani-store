import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminHeader from "@/components/admin/AdminHeader";
import InventoryManager from "@/components/admin/InventoryManager";
import type { InventoryTransaction, Product } from "@/types/database";

async function AdminInventoryContent() {
  const { userId, profile, email } = await requireAdmin();
  const supabase = await createClient();

  const [prodRes, txRes] = await Promise.all([
    supabase.from("products").select("*").order("name", { ascending: true }),
    supabase
      .from("inventory_transactions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const products = (prodRes.data ?? []) as Product[];
  const transactions = (txRes.data ?? []) as InventoryTransaction[];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <AdminHeader
        adminName={profile.full_name}
        email={email}
        activeTab="inventory"
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-stone-900">
            Manajemen Stok &amp; Inventaris
          </h1>
          <p className="text-sm text-stone-500">
            Pantau peringatan stok menipis, catat stok masuk/keluar, dan lihat
            riwayat perubahan stok.
          </p>
        </div>

        <InventoryManager
          initialProducts={products}
          initialTransactions={transactions}
          adminId={userId}
        />
      </main>
    </div>
  );
}

export default function AdminInventoryPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
          Memuat inventaris...
        </div>
      }
    >
      <AdminInventoryContent />
    </Suspense>
  );
}
