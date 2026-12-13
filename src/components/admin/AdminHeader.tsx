import Link from "next/link";
import LogoutButton from "@/components/admin/LogoutButton";

interface AdminHeaderProps {
  adminName: string;
  email?: string;
  activeTab?:
    | "dashboard"
    | "orders"
    | "products"
    | "categories"
    | "inventory"
    | "reports"
    | "settings";
}

const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", href: "/admin" },
  { key: "orders", label: "Pesanan", href: "/admin/orders" },
  { key: "products", label: "Produk", href: "/admin/products" },
  { key: "categories", label: "Kategori", href: "/admin/categories" },
  { key: "inventory", label: "Stok", href: "/admin/inventory" },
  { key: "reports", label: "Laporan", href: "/admin/reports" },
  { key: "settings", label: "Pengaturan", href: "/admin/settings" },
] as const;

export default function AdminHeader({
  adminName,
  email,
  activeTab = "dashboard",
}: AdminHeaderProps) {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <span className="text-lg font-bold text-emerald-700">
            Ghani Store — Admin
          </span>
          <p className="text-xs text-stone-500">
            Masuk sebagai {adminName}
            {email ? ` (${email})` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <nav className="flex items-center gap-1 rounded-xl bg-stone-100 p-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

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
  );
}
