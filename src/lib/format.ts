/**
 * Formats an integer amount in Indonesian Rupiah (IDR), e.g., 5000 -> "Rp 5.000".
 */
export function formatIDR(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

/**
 * Converts a display name into a URL-friendly slug, e.g., "Roti Aoka Cokelat" -> "roti-aoka-cokelat".
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
