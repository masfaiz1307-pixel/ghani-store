-- Ghani Store: derive admin identity from the authenticated Supabase session.
-- Apply this migration to a DEVELOPMENT Supabase project first.

-- Remove the old signatures that trusted a caller-supplied admin UUID.
drop function if exists public.confirm_order_and_deduct_stock(uuid, uuid);
drop function if exists public.adjust_product_stock(uuid, text, integer, text, uuid);

create or replace function public.confirm_order_and_deduct_stock(
  p_order_id uuid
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
      product_id, transaction_type, quantity_change, stock_before,
      stock_after, reference_order_id, notes, created_by
    ) values (
      v_item.product_id, 'stock_out', -v_item.quantity, v_current_stock,
      v_new_stock, p_order_id,
      'Pengurangan stok otomatis dari pesanan ' || v_order.order_code,
      auth.uid()
    );
  end loop;

  update public.orders set status = 'confirmed' where id = p_order_id;

  return jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'order_code', v_order.order_code,
    'status', 'confirmed'
  );
end;
$$;

revoke all on function public.confirm_order_and_deduct_stock(uuid) from public, anon;
grant execute on function public.confirm_order_and_deduct_stock(uuid) to authenticated;

create or replace function public.adjust_product_stock(
  p_product_id uuid,
  p_transaction_type text,
  p_quantity integer,
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product public.products%rowtype;
  v_delta integer;
  v_new_stock integer;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: only admin can adjust inventory';
  end if;

  if p_transaction_type not in ('stock_in', 'stock_out') then
    raise exception 'Tipe transaksi harus stock_in atau stock_out';
  end if;

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Jumlah harus lebih dari 0';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id
  for update;

  if not found then
    raise exception 'Produk tidak ditemukan';
  end if;

  v_delta := case when p_transaction_type = 'stock_in' then p_quantity else -p_quantity end;
  v_new_stock := v_product.stock_qty + v_delta;

  if v_new_stock < 0 then
    raise exception 'Stok tidak boleh negatif (stok saat ini: %)', v_product.stock_qty;
  end if;

  update public.products
  set stock_qty = v_new_stock,
      is_available = case
        when v_new_stock = 0 then false
        when p_transaction_type = 'stock_in' and v_new_stock > 0 then true
        else is_available
      end
  where id = p_product_id;

  insert into public.inventory_transactions (
    product_id, transaction_type, quantity_change, stock_before,
    stock_after, notes, created_by
  ) values (
    p_product_id, p_transaction_type, v_delta, v_product.stock_qty,
    v_new_stock, trim(coalesce(p_notes, '')), auth.uid()
  );

  return jsonb_build_object(
    'success', true,
    'product_id', p_product_id,
    'stock_before', v_product.stock_qty,
    'stock_after', v_new_stock
  );
end;
$$;

revoke all on function public.adjust_product_stock(uuid, text, integer, text) from public, anon;
grant execute on function public.adjust_product_stock(uuid, text, integer, text) to authenticated;

-- Enforce the workflow even if an admin client attempts a direct table update.
create or replace function public.guard_order_status_transition()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if not public.is_admin() then
    raise exception 'Unauthorized: only admin can change order status';
  end if;

  if not (
    (old.status = 'pending' and new.status in ('confirmed', 'rejected')) or
    (old.status = 'confirmed' and new.status = 'preparing') or
    (old.status = 'preparing' and new.status = 'ready') or
    (old.status = 'ready' and new.status = 'completed')
  ) then
    raise exception 'Invalid order status transition: % -> %', old.status, new.status;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_order_status_transition on public.orders;
create trigger trg_guard_order_status_transition
  before update of status on public.orders
  for each row execute function public.guard_order_status_transition();

create or replace function public.update_order_status(
  p_order_id uuid,
  p_next_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized: only admin can update orders';
  end if;

  if p_next_status not in ('rejected', 'preparing', 'ready', 'completed') then
    raise exception 'Unsupported next status';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  update public.orders
  set status = p_next_status
  where id = p_order_id;

  return jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'order_code', v_order.order_code,
    'status', p_next_status
  );
end;
$$;

revoke all on function public.update_order_status(uuid, text) from public, anon;
grant execute on function public.update_order_status(uuid, text) to authenticated;

-- Customers must create orders through the validated SECURITY DEFINER RPC,
-- not by inserting arbitrary rows directly from the browser.
drop policy if exists "Public can create orders" on public.orders;
drop policy if exists "Admin can update orders" on public.orders;
drop policy if exists "Public can create order items" on public.order_items;
drop policy if exists "Admin can insert inventory transactions" on public.inventory_transactions;

revoke insert, update, delete on public.orders from public, anon, authenticated;
revoke insert, update, delete on public.order_items from public, anon, authenticated;
revoke insert, update, delete on public.inventory_transactions from public, anon, authenticated;

-- Admin reads remain available through RLS; public catalog/settings reads
-- and authenticated admin CRUD are explicitly granted where the app needs them.
grant select on public.profiles, public.orders, public.order_items,
  public.inventory_transactions to authenticated;
grant select on public.categories, public.products, public.business_settings
  to anon, authenticated;
grant insert, update, delete on public.categories, public.products,
  public.business_settings to authenticated;

-- The public tracking code is not an authentication credential. Avoid returning
-- customer names and free-text notes from this public lookup function.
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
    'fulfillment_type', v_order.fulfillment_type,
    'status', v_order.status,
    'total_amount_idr', v_order.total_amount_idr,
    'created_at', v_order.created_at,
    'items', v_items
  );
end;
$$;

grant execute on function public.get_order_status(text) to anon, authenticated;
