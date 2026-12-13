import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminHeader from "@/components/admin/AdminHeader";
import { formatIDR } from "@/lib/format";
import { ORDER_STATUS_META } from "@/lib/order-status";
import { buildSalesReport, type OrderForReport } from "@/lib/reports";

async function AdminReportsContent() {
  const { profile, email } = await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, order_code, customer_name, status, total_amount_idr, created_at, order_items(product_id, product_name_snapshot, quantity, subtotal_idr)"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="min-h-screen bg-stone-50 text-stone-900">
        <AdminHeader
          adminName={profile.full_name}
          email={email}
          activeTab="reports"
        />
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <h1 className="text-2xl font-bold">Laporan Penjualan Ghani Store</h1>
          <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Laporan tidak dapat dimuat. Periksa koneksi database dan coba lagi.
          </p>
        </main>
      </div>
    );
  }

  const report = buildSalesReport((data ?? []) as OrderForReport[]);

  const summaryCards = [
    {
      label: "Hari Ini",
      orders: report.daily.orderCount,
      revenue: report.daily.revenueIdr,
    },
    {
      label: "7 Hari Terakhir",
      orders: report.weekly.orderCount,
      revenue: report.weekly.revenueIdr,
    },
    {
      label: "Bulan Ini",
      orders: report.monthly.orderCount,
      revenue: report.monthly.revenueIdr,
    },
    {
      label: "Total Keseluruhan",
      orders: report.allTime.orderCount,
      revenue: report.allTime.revenueIdr,
    },
  ];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <AdminHeader
        adminName={profile.full_name}
        email={email}
        activeTab="reports"
      />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            Laporan Penjualan Ghani Store
          </h1>
          <p className="text-sm text-stone-500">
            Menghitung pesanan yang sudah dikonfirmasi hingga selesai (tidak
            termasuk pesanan menunggu atau ditolak).
          </p>
        </div>

        {/* Period Summary Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs"
            >
              <p className="text-xs font-semibold uppercase text-stone-500">
                {card.label}
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-700">
                {formatIDR(card.revenue)}
              </p>
              <p className="mt-1 text-xs text-stone-600">
                {card.orders} pesanan valid
              </p>
            </div>
          ))}
        </section>

        {/* Best Selling Products */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <h2 className="text-lg font-bold text-stone-900">
            Produk Terlaris
          </h2>
          {report.bestSellers.length === 0 ? (
            <p className="mt-3 text-sm text-stone-500">
              Belum ada data penjualan. Konfirmasi pesanan terlebih dahulu di
              menu Pesanan.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                    <th className="py-2.5 pr-4">Peringkat</th>
                    <th className="py-2.5 pr-4">Produk</th>
                    <th className="py-2.5 pr-4">Terjual</th>
                    <th className="py-2.5 text-right">Total Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {report.bestSellers.map((item, idx) => (
                    <tr key={item.productId}>
                      <td className="py-3 pr-4 font-bold text-stone-500">
                        #{idx + 1}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-stone-900">
                        {item.productName}
                      </td>
                      <td className="py-3 pr-4 text-stone-700">
                        {item.quantitySold} pcs
                      </td>
                      <td className="py-3 text-right font-semibold text-emerald-700">
                        {formatIDR(item.revenueIdr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Confirmed Orders */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <h2 className="text-lg font-bold text-stone-900">
            Riwayat Penjualan Terbaru
          </h2>
          {report.validOrders.length === 0 ? (
            <p className="mt-3 text-sm text-stone-500">
              Belum ada transaksi penjualan yang dikonfirmasi.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                    <th className="py-2.5 pr-4">Kode</th>
                    <th className="py-2.5 pr-4">Pelanggan</th>
                    <th className="py-2.5 pr-4">Tanggal</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {report.validOrders.slice(0, 20).map((order) => {
                    const meta = ORDER_STATUS_META[order.status];
                    return (
                      <tr key={order.id}>
                        <td className="py-3 pr-4 font-mono text-xs font-bold text-stone-900">
                          {order.order_code}
                        </td>
                        <td className="py-3 pr-4 text-stone-800">
                          {order.customer_name}
                        </td>
                        <td className="py-3 pr-4 text-xs text-stone-500">
                          {new Date(order.created_at).toLocaleString("id-ID", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-3 text-right font-semibold text-emerald-700">
                          {formatIDR(order.total_amount_idr)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function AdminReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
          Memuat laporan penjualan...
        </div>
      }
    >
      <AdminReportsContent />
    </Suspense>
  );
}
