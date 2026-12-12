import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminHeader from "@/components/admin/AdminHeader";
import OrderManager, {
  type OrderWithItems,
} from "@/components/admin/OrderManager";

async function AdminOrdersContent() {
  const { userId, profile, email } = await requireAdmin();
  const supabase = await createClient();

  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });

  const orders = (data ?? []) as OrderWithItems[];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <AdminHeader
        adminName={profile.full_name}
        email={email}
        activeTab="orders"
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-stone-900">
            Kelola Pesanan Masuk
          </h1>
          <p className="text-sm text-stone-500">
            Terima pesanan untuk mengurangi stok otomatis, atau perbarui status
            pesanan pelanggan.
          </p>
        </div>

        <OrderManager initialOrders={orders} adminId={userId} />
      </main>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
          Memuat daftar pesanan...
        </div>
      }
    >
      <AdminOrdersContent />
    </Suspense>
  );
}
