"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { BusinessSettings } from "@/types/database";

interface SettingsFormProps {
  initialSettings: BusinessSettings | null;
}

export default function SettingsForm({ initialSettings }: SettingsFormProps) {
  const router = useRouter();
  const [businessName, setBusinessName] = useState(
    initialSettings?.business_name ?? "Ghani Store"
  );
  const [tagline, setTagline] = useState(
    initialSettings?.tagline ??
      "Aneka Indomie, Roti Aoka, Teh Botol & Minuman Segar"
  );
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialSettings?.whatsapp_number ?? ""
  );
  const [address, setAddress] = useState(initialSettings?.address ?? "");
  const [openingHours, setOpeningHours] = useState(
    initialSettings?.opening_hours ?? "08:00 - 21:00 WIB"
  );
  const [deliveryFeeIdr, setDeliveryFeeIdr] = useState(
    String(initialSettings?.delivery_fee_idr ?? 3000)
  );
  const [isStoreOpen, setIsStoreOpen] = useState(
    initialSettings?.is_store_open ?? true
  );
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const parsedFee = Number(deliveryFeeIdr);
    if (!Number.isSafeInteger(parsedFee) || parsedFee < 0) {
      setFeedback({
        type: "error",
        text: "Ongkos kirim harus berupa angka >= 0.",
      });
      return;
    }

    if (!businessName.trim()) {
      setFeedback({ type: "error", text: "Nama toko wajib diisi." });
      return;
    }

    setLoading(true);
    const supabase = createClient();

    const payload = {
      business_name: businessName.trim(),
      tagline: tagline.trim(),
      whatsapp_number: whatsappNumber.trim(),
      address: address.trim(),
      opening_hours: openingHours.trim(),
      delivery_fee_idr: parsedFee,
      is_store_open: isStoreOpen,
    };

    const { error } = initialSettings
      ? await supabase
          .from("business_settings")
          .update(payload)
          .eq("id", initialSettings.id)
      : await supabase.from("business_settings").insert(payload);

    if (error) {
      setFeedback({
        type: "error",
        text: "Gagal menyimpan pengaturan toko.",
      });
    } else {
      setFeedback({
        type: "success",
        text: "Pengaturan toko berhasil disimpan!",
      });
      router.refresh();
    }

    setLoading(false);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-2xl space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs"
    >
      {feedback && (
        <div
          role="alert"
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div>
        <label
          htmlFor="set-name"
          className="block text-sm font-medium text-stone-700"
        >
          Nama Toko
        </label>
        <input
          id="set-name"
          type="text"
          required
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      <div>
        <label
          htmlFor="set-tagline"
          className="block text-sm font-medium text-stone-700"
        >
          Tagline / Deskripsi Singkat
        </label>
        <input
          id="set-tagline"
          type="text"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="set-wa"
            className="block text-sm font-medium text-stone-700"
          >
            Nomor WhatsApp Toko
          </label>
          <input
            id="set-wa"
            type="text"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            placeholder="6281234567890"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <label
            htmlFor="set-hours"
            className="block text-sm font-medium text-stone-700"
          >
            Jam Buka
          </label>
          <input
            id="set-hours"
            type="text"
            value={openingHours}
            onChange={(e) => setOpeningHours(e.target.value)}
            placeholder="08:00 - 21:00 WIB"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="set-address"
          className="block text-sm font-medium text-stone-700"
        >
          Alamat Toko
        </label>
        <textarea
          id="set-address"
          rows={2}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      <div>
        <label
          htmlFor="set-fee"
          className="block text-sm font-medium text-stone-700"
        >
          Ongkos Kirim Delivery (IDR)
        </label>
        <input
          id="set-fee"
          type="number"
          min={0}
          required
          value={deliveryFeeIdr}
          onChange={(e) => setDeliveryFeeIdr(e.target.value)}
          className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      <label className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-sm font-medium text-stone-800">
        <input
          type="checkbox"
          checked={isStoreOpen}
          onChange={(e) => setIsStoreOpen(e.target.checked)}
          className="h-4 w-4 rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
        />
        Toko Sedang Buka (terima pesanan online dari pelanggan)
      </label>

      <button
        type="submit"
        disabled={loading}
        className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
      >
        {loading ? "Menyimpan..." : "Simpan Pengaturan"}
      </button>
    </form>
  );
}
