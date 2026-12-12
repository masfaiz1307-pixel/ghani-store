import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import StoreHeader from "@/components/store/StoreHeader";
import ProductCatalog from "@/components/store/ProductCatalog";
import type { BusinessSettings, Category, Product } from "@/types/database";
import { formatIDR } from "@/lib/format";

async function HomeContent() {
  const supabase = await createClient();

  const [settingsRes, categoriesRes, productsRes] = await Promise.all([
    supabase.from("business_settings").select("*").limit(1).maybeSingle(),
    supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase.from("products").select("*").order("name", { ascending: true }),
  ]);

  const settings = settingsRes.data as BusinessSettings | null;
  const categories = (categoriesRes.data ?? []) as Category[];
  const products = (productsRes.data ?? []) as Product[];

  const storeName = settings?.business_name || "Ghani Store";
  const tagline =
    settings?.tagline || "Aneka Indomie, Roti Aoka, Teh Botol & Minuman Segar";

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <StoreHeader
        storeName={storeName}
        tagline={tagline}
        isStoreOpen={settings?.is_store_open ?? true}
      />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {/* Hero Banner */}
        <section className="rounded-2xl bg-emerald-700 p-6 text-white shadow-sm sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
            UMKM Makanan &amp; Minuman
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Selamat Datang di {storeName}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-50 sm:text-base">
            {tagline}. Pesan praktis untuk ambil di tempat atau antar langsung.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 text-xs text-emerald-50 sm:text-sm">
            <span className="rounded-lg bg-emerald-800/70 px-3 py-1.5">
              Jam Buka: {settings?.opening_hours || "08:00 - 21:00 WIB"}
            </span>
            {settings?.address && (
              <span className="rounded-lg bg-emerald-800/70 px-3 py-1.5">
                Alamat: {settings.address}
              </span>
            )}
            {settings && settings.delivery_fee_idr > 0 && (
              <span className="rounded-lg bg-emerald-800/70 px-3 py-1.5">
                Ongkir Antar: {formatIDR(settings.delivery_fee_idr)}
              </span>
            )}
          </div>
        </section>

        {/* Live Product Catalog from Supabase */}
        <ProductCatalog categories={categories} products={products} />
      </main>

      <footer className="mt-16 border-t border-stone-200 bg-white py-6 text-center text-xs text-stone-500">
        &copy; {new Date().getFullYear()} {storeName}. Dibangun dengan Next.js
        &amp; Supabase.
      </footer>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
          Memuat katalog Ghani Store...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
