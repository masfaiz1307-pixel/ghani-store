import Link from "next/link";

const FEATURED_ITEMS = [
  {
    name: "Indomie Goreng & Kuah",
    category: "Makanan",
    description: "Berbagai varian Indomie siap saji, hangat dan nikmat.",
    price: "Rp 5.000",
  },
  {
    name: "Teh Botol Sosro",
    category: "Minuman",
    description: "Minuman teh melati segar, tersedia dingin atau biasa.",
    price: "Rp 5.000",
  },
  {
    name: "Roti Aoka",
    category: "Roti & Camilan",
    description: "Roti panggang lembut dengan berbagai pilihan rasa.",
    price: "Rp 3.000",
  },
  {
    name: "Air Mineral",
    category: "Minuman",
    description: "Air mineral kemasan botol 600ml, segar dan higienis.",
    price: "Rp 4.000",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <span className="text-xl font-bold tracking-tight text-emerald-700">
              Ghani Store
            </span>
            <p className="text-xs text-stone-500">
              Makanan &amp; Minuman Praktis
            </p>
          </div>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link
              href="/api/health"
              className="rounded-lg border border-stone-200 px-3 py-1.5 text-stone-600 transition hover:bg-stone-100"
            >
              Cek Status API
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <section className="rounded-2xl bg-emerald-700 p-6 text-white shadow-sm sm:p-10">
          <p className="text-sm font-medium uppercase tracking-wider text-emerald-100">
            Selamat Datang di Ghani Store
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Pesan Makanan &amp; Minuman Favorit Lebih Cepat
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-50 sm:text-base">
            Tersedia aneka varian Indomie, Teh Botol, Roti Aoka, dan Air
            Mineral dengan stok terpantau secara real-time.
          </p>
        </section>

        <section className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-stone-900">
              Pratinjau Menu Populer
            </h2>
            <span className="text-xs font-medium text-stone-500">
              Sprint 1 — Fondasi Aplikasi
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED_ITEMS.map((item) => (
              <div
                key={item.name}
                className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 shadow-xs"
              >
                <div>
                  <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                    {item.category}
                  </span>
                  <h3 className="mt-2 font-semibold text-stone-900">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-sm text-stone-600">
                    {item.description}
                  </p>
                </div>
                <p className="mt-4 text-base font-bold text-emerald-700">
                  {item.price}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
