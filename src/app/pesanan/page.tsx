import { Suspense } from "react";
import StoreHeader from "@/components/store/StoreHeader";
import OrderStatusLookup from "@/components/store/OrderStatusLookup";

export default function OrderStatusPage() {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <StoreHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-stone-900">
          Cek Status Pesanan
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Pantau proses pesanan Anda di Ghani Store secara real-time.
        </p>

        <div className="mt-6">
          <Suspense
            fallback={
              <div className="rounded-2xl border border-stone-200 bg-white p-6 text-sm text-stone-500">
                Memuat status pesanan...
              </div>
            }
          >
            <OrderStatusLookup />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
