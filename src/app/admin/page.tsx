import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import AdminHeader from "@/components/admin/AdminHeader";

export const instant = false;

const ADMIN_MODULES = [
  {
    title: "Kelola Produk",
    description: "Tambah, ubah, hapus, dan atur ketersediaan menu.",
    status: "Aktif",
    href: "/admin/products",
  },
  {
    title: "Kelola Kategori",
    description: "Atur kategori Makanan, Minuman, dan Camilan.",
    status: "Aktif",
    href: "/admin/categories",
  },
  {
    title: "Pesanan Masuk",
    description: "Terima atau tolak pesanan pelanggan & ubah status.",
    status: "Aktif",
    href: "/admin/orders",
  },
  {
    title: "Stok & Inventaris",
    description: "Catat stok masuk/keluar dan pantau stok menipis.",
    status: "Aktif",
    href: "/admin/inventory",
  },
  {
    title: "Laporan Penjualan",
    description: "Ringkasan omzet harian, mingguan, bulanan & terlaris.",
    status: "Aktif",
    href: "/admin/reports",
  },
  {
    title: "Pengaturan Toko",
    description: "Ubah nama toko, WhatsApp, jam buka & ongkos kirim.",
    status: "Aktif",
    href: "/admin/settings",
  },
];

async function AdminDashboardContent() {
  const { profile, email } = await requireAdmin();

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <AdminHeader
        adminName={profile.full_name}
        email={email}
        activeTab="dashboard"
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <h1 className="text-xl font-bold text-emerald-900">
            Selamat Datang, {profile.full_name}!
          </h1>
          <p className="mt-1 text-sm text-emerald-800">
            Kelola produk dan kategori Ghani Store melalui menu di bawah ini.
          </p>
        </div>

        <section className="mt-8">
          <h2 className="text-lg font-semibold text-stone-900">
            Modul Dashboard
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ADMIN_MODULES.map((mod) => {
              const cardContent = (
                <>
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${mod.href
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-stone-100 text-stone-600"
                        }`}
                    >
                      {mod.status}
                    </span>
                    {mod.href && (
                      <span className="text-xs font-semibold text-emerald-700">
                        Buka &rarr;
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-semibold text-stone-900">
                    {mod.title}
                  </h3>
                  <p className="mt-1 text-sm text-stone-600">
                    {mod.description}
                  </p>
                </>
              );

              if (mod.href) {
                return (
                  <Link
                    key={mod.title}
                    href={mod.href}
                    className="block rounded-xl border border-stone-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                  >
                    {cardContent}
                  </Link>
                );
              }

              return (
                <div
                  key={mod.title}
                  className="rounded-xl border border-stone-200 bg-white/70 p-5"
                >
                  {cardContent}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
          Memuat dashboard admin...
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
