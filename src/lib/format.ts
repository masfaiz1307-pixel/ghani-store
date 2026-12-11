/**
 * Formats an integer amount in Indonesian Rupiah (IDR), e.g., 5000 -> "Rp 5.000".
 */
export function formatIDR(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}
