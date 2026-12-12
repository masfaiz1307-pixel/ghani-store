-- ============================================================================
-- Ghani Store - Customer Order Creation & Status Lookup RPCs
-- Run this in Supabase SQL Editor
-- ============================================================================

-- 1. Create Customer Order safely on the server (calculates real prices & checks stock)
create or replace function public.create_customer_order(
  p_customer_name text,
  p_customer_whatsapp text,
  p_fulfillment_type text,
  p_delivery_address text,
  p_notes text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.business_settings%rowtype;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_items_total integer := 0;
  v_delivery_fee integer := 0;
  v_grand_total integer := 0;
  v_order_id uuid;
  v_order_code text;
begin
  if trim(coalesce(p_customer_name, '')) = '' then
    raise exception 'Nama pelanggan wajib diisi';
  end if;

  if trim(coalesce(p_customer_whatsapp, '')) = '' then
    raise exception 'Nomor WhatsApp wajib diisi';
  end if;

  if p_fulfillment_type not in ('pickup', 'delivery') then
    raise exception 'Metode pengambilan tidak valid';
  end if;

  if p_fulfillment_type = 'delivery' and trim(coalesce(p_delivery_address, '')) = '' then
    raise exception 'Alamat pengiriman wajib diisi untuk metode antar';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang belanja masih kosong';
  end if;

  select * into v_settings
  from public.business_settings
  limit 1;

  if found and not v_settings.is_store_open then
    raise exception 'Maaf, toko sedang tutup sementara';
  end if;

  if p_fulfillment_type = 'delivery' and found then
    v_delivery_fee := coalesce(v_settings.delivery_fee_idr, 0);
  end if;

  -- Generate unique order code like GS-20261212-4821
  v_order_code := 'GS-' || to_char(now(), 'YYYYMMDD') || '-' ||
    lpad((floor(random() * 9000 + 1000))::integer::text, 4, '0');

  -- Pre-validate all items and compute total from real database prices
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Jumlah produk tidak valid';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid;

    if not found then
      raise exception 'Produk tidak ditemukan';
    end if;

    if not v_product.is_available or v_product.stock_qty < v_qty then
      raise exception 'Stok tidak mencukupi untuk % (tersedia: %)',
        v_product.name, v_product.stock_qty;
    end if;

    v_items_total := v_items_total + (v_product.price_idr * v_qty);
  end loop;

  v_grand_total := v_items_total + v_delivery_fee;

  insert into public.orders (
    order_code,
    customer_name,
    customer_whatsapp,
    fulfillment_type,
    delivery_address,
    notes,
    status,
    total_amount_idr
  ) values (
    v_order_code,
    trim(p_customer_name),
    trim(p_customer_whatsapp),
    p_fulfillment_type,
    case when p_fulfillment_type = 'delivery' then trim(coalesce(p_delivery_address, '')) else '' end,
    trim(coalesce(p_notes, '')),
    'pending',
    v_grand_total
  )
  returning id into v_order_id;

  -- Insert order items with price snapshots
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::integer;
    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid;

    insert into public.order_items (
      order_id,
      product_id,
      product_name_snapshot,
      unit_price_idr,
      quantity,
      subtotal_idr
    ) values (
      v_order_id,
      v_product.id,
      v_product.name,
      v_product.price_idr,
      v_qty,
      v_product.price_idr * v_qty
    );
  end loop;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_code', v_order_code,
    'total_amount_idr', v_grand_total,
    'status', 'pending'
  );
end;
$$;

-- 2. Safe public Order Status lookup by exact order_code
create or replace function public.get_order_status(p_order_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_items jsonb;
begin
  select * into v_order
  from public.orders
  where upper(order_code) = upper(trim(coalesce(p_order_code, '')))
  limit 1;

  if not found then
    return null;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'product_name', oi.product_name_snapshot,
        'unit_price_idr', oi.unit_price_idr,
        'quantity', oi.quantity,
        'subtotal_idr', oi.subtotal_idr
      )
    ),
    '[]'::jsonb
  )
  into v_items
  from public.order_items oi
  where oi.order_id = v_order.id;

  return jsonb_build_object(
    'order_code', v_order.order_code,
    'customer_name', v_order.customer_name,
    'fulfillment_type', v_order.fulfillment_type,
    'status', v_order.status,
    'total_amount_idr', v_order.total_amount_idr,
    'notes', v_order.notes,
    'created_at', v_order.created_at,
    'items', v_items
  );
end;
$$;

grant execute on function public.create_customer_order(text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.get_order_status(text) to anon, authenticated;
