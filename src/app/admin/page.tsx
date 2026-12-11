import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import LogoutButton from "@/components/admin/LogoutButton";

const ADMIN_MODULES = [
  {
    title: "Kelola Produk",
    description: "Tambah, ubah, hapus, dan atur ketersediaan menu.",
    status: "Berikutnya (Sprint 1)",
  },
  {
    title: "Kelola Kategori",
    description: "Atur kategori Makanan, Minuman, dan Camilan.",
    status: "Berikutnya (Sprint 1)",
  },
  {
    title: "Pesanan Masuk",
    description: "Terima atau tolak pesanan pelanggan & ubah status.",
    status: "Sprint 2",
  },
  {
    title: "Stok & Inventaris",
    description: "Catat stok masuk/keluar dan pantau stok menipis.",
    status: "Sprint 2",
  },
  {
    title: "Laporan Penjualan",
    description: "Ringkasan omzet harian, mingguan, bulanan & terlaris.",
    status: "Sprint 2",
  },
  {
    title: "Pengaturan Toko",
    description: "Ubah nama toko, WhatsApp, jam buka & ongkos kirim.",
    status: "Sprint 2",
  },
];

async function AdminDashboardContent() {
  const { profile, email } = await requireAdmin();

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <span className="text-lg font-bold text-emerald-700">
              Ghani Store — Admin
            </span>
            <p className="text-xs text-stone-500">
              Masuk sebagai {profile.full_name} ({email})
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-100"
            >
              Lihat Toko
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <h1 className="text-xl font-bold text-emerald-900">
            Selamat Datang, {profile.full_name}!
          </h1>
          <p className="mt-1 text-sm text-emerald-800">
            Autentikasi Admin berhasil. Halaman ini terlindungi oleh Supabase
            Auth dan Row Level Security (RLS).
          </p>
        </div>

        <section className="mt-8">
          <h2 className="text-lg font-semibold text-stone-900">
            Modul Dashboard
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ADMIN_MODULES.map((mod) => (
              <div
                key={mod.title}
                className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
              >
                <span className="inline-block rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
                  {mod.status}
                </span>
                <h3 className="mt-3 font-semibold text-stone-900">
                  {mod.title}
                </h3>
                <p className="mt-1 text-sm text-stone-600">{mod.description}</p>
              </div>
            ))}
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
