-- ============================================================================
-- ShoeStore - 001: Skema tabel, relasi, indeks, trigger
-- Jalankan di Supabase SQL Editor (urutan: 001 -> 002 -> 003 -> 004 -> 005)
-- ============================================================================

-- ---------- profiles (1:1 dengan auth.users) --------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  phone       text check (phone is null or char_length(phone) <= 20),
  address     text check (address is null or char_length(address) <= 500),
  role        text not null default 'customer' check (role in ('admin', 'customer')),
  created_at  timestamptz not null default now()
);

-- ---------- categories -------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (char_length(name) between 2 and 60),
  slug        text not null unique,
  description text check (description is null or char_length(description) <= 300),
  created_at  timestamptz not null default now()
);

-- ---------- products ---------------------------------------------------------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name        text not null check (char_length(name) between 2 and 120),
  slug        text not null unique,
  description text not null default '' check (char_length(description) <= 4000),
  price       numeric(14,2) not null check (price >= 0),
  is_featured boolean not null default false,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_created_idx on public.products(created_at desc);

-- ---------- product_images (URL menunjuk ke Supabase Storage) ---------------
create table if not exists public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products(id) on delete cascade,
  url          text not null,
  storage_path text,                       -- null = gambar eksternal/demo (bukan di Storage)
  is_primary   boolean not null default false,
  position     int not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images(product_id);

-- ---------- product_variants (ukuran + warna + stok) ------------------------
create table if not exists public.product_variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  size        text not null check (char_length(size) between 1 and 10),
  color       text not null default '' check (char_length(color) <= 40),
  stock       int  not null default 0 check (stock >= 0),
  created_at  timestamptz not null default now(),
  unique (product_id, size, color)
);
create index if not exists product_variants_product_idx on public.product_variants(product_id);

-- ---------- carts & cart_items ----------------------------------------------
create table if not exists public.carts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id         uuid primary key default gen_random_uuid(),
  cart_id    uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity   int  not null check (quantity > 0 and quantity <= 99),
  created_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);
create index if not exists cart_items_cart_idx on public.cart_items(cart_id);

-- ---------- orders / order_items / payments ---------------------------------
create sequence if not exists public.order_number_seq;

create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  order_number   text not null unique
                 default ('SS-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-' ||
                          lpad(nextval('public.order_number_seq')::text, 5, '0')),
  user_id        uuid not null references public.profiles(id) on delete restrict,
  status         text not null default 'pending'
                 check (status in ('pending', 'diproses', 'dikirim', 'selesai', 'dibatalkan')),
  payment_method text not null check (payment_method in ('bank_transfer', 'cod', 'simulated')),
  payment_status text not null default 'pending'
                 check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  recipient_name text not null check (char_length(recipient_name) between 2 and 120),
  phone          text not null check (char_length(phone) between 8 and 20),
  address        text not null check (char_length(address) between 10 and 500),
  notes          text check (notes is null or char_length(notes) <= 500),
  total          numeric(14,2) not null default 0 check (total >= 0),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders(user_id);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists orders_created_idx on public.orders(created_at desc);

create table if not exists public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete cascade,
  variant_id   uuid references public.product_variants(id) on delete set null,
  product_name text not null,          -- snapshot, tetap ada walau produk dihapus
  size         text not null,
  color        text not null default '',
  unit_price   numeric(14,2) not null check (unit_price >= 0),
  quantity     int not null check (quantity > 0),
  image_url    text
);
create index if not exists order_items_order_idx on public.order_items(order_id);
create index if not exists order_items_variant_idx on public.order_items(variant_id);

create table if not exists public.payments (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null unique references public.orders(id) on delete cascade,
  method       text not null check (method in ('bank_transfer', 'cod', 'simulated')),
  amount       numeric(14,2) not null check (amount >= 0),
  status       text not null default 'pending'
               check (status in ('pending', 'paid', 'failed', 'refunded')),
  paid_at      timestamptz,
  confirmed_by uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);

-- ---------- Trigger: updated_at ---------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

-- ---------- Trigger: buat profile otomatis saat user mendaftar --------------
-- Role SELALU 'customer' dari sini. Data metadata dari client tidak dipakai untuk role.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    left(coalesce(new.raw_user_meta_data->>'full_name', ''), 120),
    nullif(left(coalesce(new.raw_user_meta_data->>'phone', ''), 20), '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Trigger: cegah eskalasi role / ubah email dari client -----------
-- auth.uid() null = dijalankan dari SQL Editor / service role (boleh promosi admin).
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    if new.id is distinct from old.id then
      raise exception 'id profil tidak boleh diubah';
    end if;
    if new.role is distinct from old.role and not public.is_admin() then
      raise exception 'Anda tidak diizinkan mengubah role';
    end if;
    new.email := old.email;
  end if;
  return new;
end $$;
