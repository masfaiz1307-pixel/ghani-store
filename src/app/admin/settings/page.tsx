import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminHeader from "@/components/admin/AdminHeader";
import SettingsForm from "@/components/admin/SettingsForm";
import type { BusinessSettings } from "@/types/database";

async function AdminSettingsContent() {
  const { profile, email } = await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("business_settings")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <AdminHeader
        adminName={profile.full_name}
        email={email}
        activeTab="settings"
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-stone-900">
            Pengaturan Toko
          </h1>
          <p className="text-sm text-stone-500">
            Atur informasi Ghani Store, ongkos kirim, dan status buka/tutup
            toko.
          </p>
        </div>

        {error ? (
          <p role="alert" className="max-w-2xl rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Pengaturan toko tidak dapat dimuat. Periksa koneksi database dan coba lagi.
          </p>
        ) : (
          <SettingsForm
            initialSettings={(data as BusinessSettings | null) ?? null}
          />
        )}
      </main>
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
          Memuat pengaturan toko...
        </div>
      }
    >
      <AdminSettingsContent />
    </Suspense>
  );
}
