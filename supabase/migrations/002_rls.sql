-- ============================================================================
-- ShoeStore - 002: Row Level Security
-- Otorisasi ditegakkan di database, bukan hanya dengan menyembunyikan menu.
-- ============================================================================

-- Helper: apakah pengguna saat ini admin? (security definer agar tidak rekursif di RLS)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Pasang trigger penjaga profil (butuh is_admin)
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Aktifkan RLS di semua tabel
alter table public.profiles         enable row level security;
alter table public.categories       enable row level security;
alter table public.products         enable row level security;
alter table public.product_images   enable row level security;
alter table public.product_variants enable row level security;
alter table public.carts            enable row level security;
alter table public.cart_items       enable row level security;
alter table public.orders           enable row level security;
alter table public.order_items      enable row level security;
alter table public.payments         enable row level security;

-- ---------- profiles ---------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles for update
  using (public.is_admin()) with check (public.is_admin());
-- INSERT hanya lewat trigger handle_new_user. DELETE tidak diberikan ke client.

-- ---------- categories (publik baca, admin tulis) ---------------------------
drop policy if exists categories_select on public.categories;
create policy categories_select on public.categories for select using (true);

drop policy if exists categories_admin_all on public.categories;
create policy categories_admin_all on public.categories for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------- products ---------------------------------------------------------
drop policy if exists products_select on public.products;
create policy products_select on public.products for select
  using (is_active or public.is_admin());

drop policy if exists products_admin_all on public.products;
create policy products_admin_all on public.products for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------- product_images ---------------------------------------------------
drop policy if exists product_images_select on public.product_images;
create policy product_images_select on public.product_images for select
  using (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_id and p.is_active)
  );

drop policy if exists product_images_admin_all on public.product_images;
create policy product_images_admin_all on public.product_images for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------- product_variants -------------------------------------------------
drop policy if exists product_variants_select on public.product_variants;
create policy product_variants_select on public.product_variants for select
  using (
    public.is_admin()
    or exists (select 1 from public.products p where p.id = product_id and p.is_active)
  );

drop policy if exists product_variants_admin_all on public.product_variants;
create policy product_variants_admin_all on public.product_variants for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------- carts (milik sendiri) -------------------------------------------
drop policy if exists carts_own on public.carts;
create policy carts_own on public.carts for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists cart_items_own on public.cart_items;
create policy cart_items_own on public.cart_items for all
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

-- ---------- orders / order_items / payments ---------------------------------
-- Customer: hanya BACA miliknya. Pembuatan & perubahan status lewat fungsi RPC (003).
drop policy if exists orders_select on public.orders;
create policy orders_select on public.orders for select
  using (user_id = auth.uid() or public.is_admin());

-- Admin hanya boleh menghapus pesanan yang sudah dibatalkan (stok sudah dikembalikan).
drop policy if exists orders_admin_delete on public.orders;
create policy orders_admin_delete on public.orders for delete
  using (public.is_admin() and status = 'dibatalkan');

drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );
