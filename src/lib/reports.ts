import type { Order, OrderItem } from "@/types/database";

export type OrderForReport = Pick<
  Order,
  "id" | "order_code" | "customer_name" | "status" | "total_amount_idr" | "created_at"
> & {
  order_items: Pick<
    OrderItem,
    "product_id" | "product_name_snapshot" | "quantity" | "subtotal_idr"
  >[];
};

export interface PeriodSummary {
  orderCount: number;
  revenueIdr: number;
}

export interface BestSellerItem {
  productId: string;
  productName: string;
  quantitySold: number;
  revenueIdr: number;
}

export interface SalesReportSummary {
  daily: PeriodSummary;
  weekly: PeriodSummary;
  monthly: PeriodSummary;
  allTime: PeriodSummary;
  bestSellers: BestSellerItem[];
  validOrders: OrderForReport[];
}

const REVENUE_STATUSES = new Set([
  "confirmed",
  "preparing",
  "ready",
  "completed",
]);

/** Returns a YYYY-MM-DD date key in the store's WIB timezone. */
function getJakartaDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function shiftDateKey(dateKey: string, dayOffset: number): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  return date.toISOString().slice(0, 10);
}

/**
 * Computes daily, 7-day weekly, monthly, all-time sales and best-selling products.
 * Calendar periods follow Asia/Jakarta (WIB), independent of the server timezone.
 */
export function buildSalesReport(
  orders: OrderForReport[],
  now = new Date()
): SalesReportSummary {
  const validOrders = orders.filter((order) => REVENUE_STATUSES.has(order.status));
  const todayKey = getJakartaDateKey(now);
  const weekStartKey = shiftDateKey(todayKey, -6);
  const monthKey = todayKey.slice(0, 7);

  const daily: PeriodSummary = { orderCount: 0, revenueIdr: 0 };
  const weekly: PeriodSummary = { orderCount: 0, revenueIdr: 0 };
  const monthly: PeriodSummary = { orderCount: 0, revenueIdr: 0 };
  const allTime: PeriodSummary = { orderCount: 0, revenueIdr: 0 };
  const productTotals = new Map<string, BestSellerItem>();

  for (const order of validOrders) {
    const createdAt = new Date(order.created_at);
    if (Number.isNaN(createdAt.getTime())) continue;
    const orderDateKey = getJakartaDateKey(createdAt);

    allTime.orderCount += 1;
    allTime.revenueIdr += order.total_amount_idr;

    if (orderDateKey === todayKey) {
      daily.orderCount += 1;
      daily.revenueIdr += order.total_amount_idr;
    }
    if (orderDateKey >= weekStartKey && orderDateKey <= todayKey) {
      weekly.orderCount += 1;
      weekly.revenueIdr += order.total_amount_idr;
    }
    if (orderDateKey.startsWith(monthKey) && orderDateKey <= todayKey) {
      monthly.orderCount += 1;
      monthly.revenueIdr += order.total_amount_idr;
    }

    for (const item of order.order_items ?? []) {
      const existing = productTotals.get(item.product_id);
      if (existing) {
        existing.quantitySold += item.quantity;
        existing.revenueIdr += item.subtotal_idr;
      } else {
        productTotals.set(item.product_id, {
          productId: item.product_id,
          productName: item.product_name_snapshot,
          quantitySold: item.quantity,
          revenueIdr: item.subtotal_idr,
        });
      }
    }
  }

  const bestSellers = Array.from(productTotals.values()).sort(
    (a, b) => b.quantitySold - a.quantitySold || a.productName.localeCompare(b.productName)
  );

  return { daily, weekly, monthly, allTime, bestSellers, validOrders };
}
