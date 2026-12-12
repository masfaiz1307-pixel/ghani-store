import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import StoreHeader from "@/components/store/StoreHeader";
import CheckoutForm from "@/components/store/CheckoutForm";
import type { BusinessSettings } from "@/types/database";

async function CheckoutContent() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("business_settings")
    .select("*")
    .limit(1)
    .maybeSingle();

  const settings = data as BusinessSettings | null;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <StoreHeader
        storeName={settings?.business_name || "Ghani Store"}
        tagline={settings?.tagline || "Makanan & Minuman Praktis"}
        isStoreOpen={settings?.is_store_open ?? true}
      />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link
          href="/keranjang"
          className="text-sm font-medium text-stone-600 hover:text-emerald-700"
        >
          &larr; Kembali ke Keranjang
        </Link>

        <h1 className="mt-3 text-2xl font-bold text-stone-900">
          Checkout Pesanan
        </h1>
        <p className="text-sm text-stone-500">
          Lengkapi nama dan nomor WhatsApp Anda untuk mengirim pesanan ke Ghani
          Store.
        </p>

        <CheckoutForm
          deliveryFeeIdr={settings?.delivery_fee_idr ?? 0}
          isStoreOpen={settings?.is_store_open ?? true}
        />
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
          Memuat halaman checkout...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
