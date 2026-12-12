import type { OrderStatus } from "@/types/database";

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; description: string }
> = {
  pending: {
    label: "Menunggu Konfirmasi",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    description: "Pesanan Anda sudah masuk dan menunggu konfirmasi pemilik toko.",
  },
  confirmed: {
    label: "Dikonfirmasi",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
    description: "Pesanan telah diterima oleh Ghani Store.",
  },
  preparing: {
    label: "Sedang Disiapkan",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
    description: "Pesanan Anda sedang disiapkan.",
  },
  ready: {
    label: "Siap Diambil / Diantar",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    description: "Pesanan sudah siap untuk diambil atau sedang dalam pengantaran.",
  },
  completed: {
    label: "Selesai",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-300",
    description: "Pesanan telah selesai. Terima kasih telah berbelanja di Ghani Store!",
  },
  rejected: {
    label: "Ditolak",
    badgeClass: "bg-red-50 text-red-800 border-red-200",
    description: "Maaf, pesanan tidak dapat diproses oleh toko.",
  },
};
