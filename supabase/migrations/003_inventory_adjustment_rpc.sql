-- ============================================================================
-- Ghani Store - Safe Admin Inventory Adjustment RPC
-- Run this in Supabase SQL Editor
-- ============================================================================

create or replace function public.adjust_product_stock(
  p_product_id uuid,
  p_transaction_type text,
  p_quantity integer,
  p_notes text,
  p_admin_id uuid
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
    product_id,
    transaction_type,
    quantity_change,
    stock_before,
    stock_after,
    notes,
    created_by
  ) values (
    p_product_id,
    p_transaction_type,
    v_delta,
    v_product.stock_qty,
    v_new_stock,
    trim(coalesce(p_notes, '')),
    p_admin_id
  );

  return jsonb_build_object(
    'success', true,
    'product_id', p_product_id,
    'stock_before', v_product.stock_qty,
    'stock_after', v_new_stock
  );
end;
$$;

grant execute on function public.adjust_product_stock(uuid, text, integer, text, uuid) to authenticated;
