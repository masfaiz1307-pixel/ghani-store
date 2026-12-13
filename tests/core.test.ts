import test from "node:test";
import assert from "node:assert/strict";
import { formatIDR, slugify } from "../src/lib/format";
import { buildSalesReport, type OrderForReport } from "../src/lib/reports";
import { ORDER_STATUS_META } from "../src/lib/order-status";

test("formatIDR formats Indonesian Rupiah correctly", () => {
  assert.equal(formatIDR(0), "Rp 0");
  assert.equal(formatIDR(5000), "Rp 5.000");
  assert.equal(formatIDR(125000), "Rp 125.000");
});

test("slugify generates clean URL slugs", () => {
  assert.equal(slugify("Indomie Goreng Original"), "indomie-goreng-original");
  assert.equal(slugify("Roti Aoka & Teh Botol!"), "roti-aoka-teh-botol");
});

test("ORDER_STATUS_META covers all 6 order statuses", () => {
  const expected = [
    "pending",
    "confirmed",
    "preparing",
    "ready",
    "completed",
    "rejected",
  ];
  for (const status of expected) {
    assert.ok(ORDER_STATUS_META[status as keyof typeof ORDER_STATUS_META]);
    assert.ok(
      ORDER_STATUS_META[status as keyof typeof ORDER_STATUS_META].label.length > 0
    );
  }
});

test("buildSalesReport excludes pending/rejected orders and ranks best sellers", () => {
  const now = new Date("2026-12-13T10:00:00.000Z");
  const sampleOrders: OrderForReport[] = [
  {
    id: "order-1",
    order_code: "GS-20261213-1001",
    customer_name: "Budi",
    status: "completed",
    total_amount_idr: 15000,
    created_at: "2026-12-13T08:00:00.000Z",
    order_items: [
      {
        product_id: "prod-indomie",
        product_name_snapshot: "Indomie Goreng Original",
        quantity: 2,
        subtotal_idr: 10000,
      },
      {
        product_id: "prod-teh",
        product_name_snapshot: "Teh Botol Sosro 450ml",
        quantity: 1,
        subtotal_idr: 5000,
      },
    ],
  },
  {
    id: "order-2",
    order_code: "GS-20261213-1002",
    customer_name: "Siti",
    status: "pending",
    total_amount_idr: 10000,
    created_at: "2026-12-13T09:00:00.000Z",
    order_items: [
      {
        product_id: "prod-teh",
        product_name_snapshot: "Teh Botol Sosro 450ml",
        quantity: 2,
        subtotal_idr: 10000,
      },
    ],
  },
];

  const report = buildSalesReport(sampleOrders, now);
  assert.equal(report.allTime.orderCount, 1);
  assert.equal(report.allTime.revenueIdr, 15000);
  assert.equal(report.bestSellers[0].productName, "Indomie Goreng Original");
  assert.equal(report.bestSellers[0].quantitySold, 2);
});

test("buildSalesReport uses WIB calendar days across UTC midnight", () => {
  const report = buildSalesReport(
    [
      {
        id: "ord-wib",
        order_code: "GS-20261213-1003",
        customer_name: "Customer",
        status: "completed",
        total_amount_idr: 7000,
        created_at: "2026-12-13T16:55:00.000Z", // 23:55 WIB on Dec 13
        order_items: [],
      },
    ],
    new Date("2026-12-13T17:30:00.000Z") // 00:30 WIB on Dec 14
  );

  assert.equal(report.daily.orderCount, 0);
  assert.equal(report.weekly.orderCount, 1);
  assert.equal(report.monthly.orderCount, 1);
});
