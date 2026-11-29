-- ============================================================================
-- Ghani Store - Initial Database Schema (PostgreSQL / Supabase)
-- Tables: profiles, categories, products, orders, order_items,
--         inventory_transactions, business_settings
-- ============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES (Admin users linked to Supabase Auth)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. PRODUCTS
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text default '',
  price_idr integer not null check (price_idr >= 0),
  image_url text default '',
  stock_qty integer not null default 0 check (stock_qty >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. ORDERS
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_name text not null,
  customer_whatsapp text not null,
  fulfillment_type text not null check (fulfillment_type in ('pickup', 'delivery')),
  delivery_address text default '',
  notes text default '',
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'preparing', 'ready', 'completed', 'rejected')),
  total_amount_idr integer not null check (total_amount_idr >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. ORDER ITEMS
-- ----------------------------------------------------------------------------
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_name_snapshot text not null,
  unit_price_idr integer not null check (unit_price_idr >= 0),
  quantity integer not null check (quantity > 0),
  subtotal_idr integer not null check (subtotal_idr >= 0)
);

-- ----------------------------------------------------------------------------
-- 6. INVENTORY TRANSACTIONS
-- ----------------------------------------------------------------------------
create table if not exists public.inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  transaction_type text not null check (transaction_type in ('stock_in', 'stock_out', 'adjustment')),
  quantity_change integer not null,
  stock_before integer not null check (stock_before >= 0),
  stock_after integer not null check (stock_after >= 0),
  reference_order_id uuid references public.orders(id) on delete set null,
  notes text default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 7. BUSINESS SETTINGS
-- ----------------------------------------------------------------------------
create table if not exists public.business_settings (
  id uuid primary key default gen_random_uuid(),
  business_name text not null default 'Ghani Store',
  tagline text default 'Makanan & Minuman Praktis',
  whatsapp_number text not null default '',
  address text default '',
  opening_hours text default '08:00 - 21:00 WIB',
  is_store_open boolean not null default true,
  delivery_fee_idr integer not null default 0 check (delivery_fee_idr >= 0),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- UPDATED_AT TRIGGER HELPER
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists trg_business_settings_updated_at on public.business_settings;
create trigger trg_business_settings_updated_at
  before update on public.business_settings
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- ADMIN CHECK HELPER (Used by Row Level Security)
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- SAFE ORDER CONFIRMATION & STOCK DEDUCTION (Atomic Transaction)
-- Prevents negative stock and duplicate order processing.
-- ----------------------------------------------------------------------------
create or replace function public.confirm_order_and_deduct_stock(
  p_order_id uuid,
  p_admin_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_current_stock integer;
  v_new_stock integer;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: only admin can confirm orders';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_order.status <> 'pending' then
    raise exception 'Order already processed (current status: %)', v_order.status;
  end if;

  for v_item in
    select oi.product_id, oi.product_name_snapshot, oi.quantity
    from public.order_items oi
    where oi.order_id = p_order_id
  loop
    select stock_qty into v_current_stock
    from public.products
    where id = v_item.product_id
    for update;

    if not found then
      raise exception 'Product % not found', v_item.product_name_snapshot;
    end if;

    if v_current_stock < v_item.quantity then
      raise exception 'Stok tidak mencukupi untuk % (tersedia: %, diminta: %)',
        v_item.product_name_snapshot, v_current_stock, v_item.quantity;
    end if;

    v_new_stock := v_current_stock - v_item.quantity;

    update public.products
    set stock_qty = v_new_stock,
        is_available = case when v_new_stock = 0 then false else is_available end
    where id = v_item.product_id;

    insert into public.inventory_transactions (
      product_id,
      transaction_type,
      quantity_change,
      stock_before,
      stock_after,
      reference_order_id,
      notes,
      created_by
    ) values (
      v_item.product_id,
      'stock_out',
      -v_item.quantity,
      v_current_stock,
      v_new_stock,
      p_order_id,
      'Pengurangan stok otomatis dari pesanan ' || v_order.order_code,
      p_admin_id
    );
  end loop;

  update public.orders
  set status = 'confirmed'
  where id = p_order_id;

  return jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'order_code', v_order.order_code,
    'status', 'confirmed'
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.business_settings enable row level security;

-- Profiles: Admin can read own profile
create policy "Admin can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Categories: Public read, Admin write
create policy "Public can view categories"
  on public.categories for select
  using (true);

create policy "Admin can manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- Products: Public read, Admin write
create policy "Public can view products"
  on public.products for select
  using (true);

create policy "Admin can manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- Orders: Public can create orders, Admin can view & update all orders
create policy "Public can create orders"
  on public.orders for insert
  with check (true);

create policy "Admin can view all orders"
  on public.orders for select
  using (public.is_admin());

create policy "Admin can update orders"
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());

-- Order Items: Public can insert items for orders, Admin can view all
create policy "Public can create order items"
  on public.order_items for insert
  with check (true);

create policy "Admin can view all order items"
  on public.order_items for select
  using (public.is_admin());

-- Inventory Transactions: Admin only
create policy "Admin can view inventory transactions"
  on public.inventory_transactions for select
  using (public.is_admin());

create policy "Admin can insert inventory transactions"
  on public.inventory_transactions for insert
  with check (public.is_admin());

-- Business Settings: Public read, Admin write
create policy "Public can view business settings"
  on public.business_settings for select
  using (true);

create policy "Admin can manage business settings"
  on public.business_settings for all
  using (public.is_admin())
  with check (public.is_admin());
