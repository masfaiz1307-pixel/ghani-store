export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "rejected";

export type FulfillmentType = "pickup" | "delivery";

export type InventoryTransactionType = "stock_in" | "stock_out" | "adjustment";

export interface Profile {
  id: string;
  full_name: string;
  role: "admin";
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  created_at: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string;
  price_idr: number;
  image_url: string;
  stock_qty: number;
  low_stock_threshold: number;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  order_code: string;
  customer_name: string;
  customer_whatsapp: string;
  fulfillment_type: FulfillmentType;
  delivery_address: string;
  notes: string;
  status: OrderStatus;
  total_amount_idr: number;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name_snapshot: string;
  unit_price_idr: number;
  quantity: number;
  subtotal_idr: number;
}

export interface InventoryTransaction {
  id: string;
  product_id: string;
  transaction_type: InventoryTransactionType;
  quantity_change: number;
  stock_before: number;
  stock_after: number;
  reference_order_id: string | null;
  notes: string;
  created_by: string | null;
  created_at: string;
}

export interface BusinessSettings {
  id: string;
  business_name: string;
  tagline: string;
  whatsapp_number: string;
  address: string;
  opening_hours: string;
  is_store_open: boolean;
  delivery_fee_idr: number;
  updated_at: string;
}
