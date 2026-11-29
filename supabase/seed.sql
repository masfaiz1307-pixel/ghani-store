-- ============================================================================
-- Ghani Store - Initial Seed Data
-- Run this AFTER 001_initial_schema.sql in Supabase SQL Editor
-- ============================================================================

-- 1. Business Settings
insert into public.business_settings (
  business_name,
  tagline,
  whatsapp_number,
  address,
  opening_hours,
  is_store_open,
  delivery_fee_idr
)
select
  'Ghani Store',
  'Aneka Indomie, Roti Aoka, Teh Botol & Minuman Segar',
  '6281234567890',
  'Jl. Contoh UMKM No. 12, Indonesia',
  '08:00 - 21:00 WIB',
  true,
  3000
where not exists (select 1 from public.business_settings);

-- 2. Categories
insert into public.categories (name, slug, sort_order) values
  ('Makanan', 'makanan', 1),
  ('Minuman', 'minuman', 2),
  ('Roti & Camilan', 'roti-camilan', 3)
on conflict (slug) do nothing;

-- 3. Products for Ghani Store
insert into public.products (
  category_id,
  name,
  slug,
  description,
  price_idr,
  stock_qty,
  low_stock_threshold,
  is_available
)
values
  (
    (select id from public.categories where slug = 'makanan'),
    'Indomie Goreng Original',
    'indomie-goreng-original',
    'Indomie goreng klasik lengkap dengan bawang goreng renyah.',
    5000,
    25,
    5,
    true
  ),
  (
    (select id from public.categories where slug = 'makanan'),
    'Indomie Kuah Soto Mie',
    'indomie-kuah-soto-mie',
    'Indomie kuah rasa soto mie hangat dan gurih.',
    5000,
    20,
    5,
    true
  ),
  (
    (select id from public.categories where slug = 'makanan'),
    'Indomie Goreng Rendang',
    'indomie-goreng-rendang',
    'Indomie goreng dengan bumbu rendang khas yang kaya rasa.',
    5500,
    15,
    5,
    true
  ),
  (
    (select id from public.categories where slug = 'minuman'),
    'Teh Botol Sosro 450ml',
    'teh-botol-sosro-450ml',
    'Minuman teh melati asli dalam kemasan botol praktis.',
    5000,
    30,
    6,
    true
  ),
  (
    (select id from public.categories where slug = 'minuman'),
    'Air Mineral 600ml',
    'air-mineral-600ml',
    'Air mineral kemasan botol 600ml, segar dan higienis.',
    4000,
    40,
    8,
    true
  ),
  (
    (select id from public.categories where slug = 'roti-camilan'),
    'Roti Aoka Cokelat',
    'roti-aoka-cokelat',
    'Roti panggang lembut dengan isian selai cokelat manis.',
    3000,
    24,
    5,
    true
  ),
  (
    (select id from public.categories where slug = 'roti-camilan'),
    'Roti Aoka Keju',
    'roti-aoka-keju',
    'Roti panggang lembut dengan isian krim keju gurih.',
    3000,
    24,
    5,
    true
  )
on conflict (slug) do nothing;
