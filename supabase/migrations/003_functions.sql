-- ============================================================================
-- ShoeStore - 003: Fungsi transaksi (checkout, status pesanan, pembayaran)
--
-- ALUR STOK:
--   * Stok dikurangi secara atomik saat customer MENGONFIRMASI pesanan (place_order),
--     dengan row lock agar tidak terjadi overselling.
--   * Stok dikembalikan otomatis jika pesanan dibatalkan (oleh customer saat pending,
--     atau oleh admin).
--   * Harga SELALU dihitung ulang di database dari tabel products (bukan dari client).
-- ============================================================================

-- ---------- place_order -----------------------------------------------------
create or replace function public.place_order(
  p_name text,
  p_phone text,
  p_address text,
  p_payment_method text,
  p_notes text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_cart    uuid;
  v_order   uuid;
  v_total   numeric(14,2) := 0;
  v_count   int := 0;
  v_item    record;
  v_pay_st  text;
begin
  if v_uid is null then
    raise exception 'Silakan login terlebih dahulu';
  end if;

  p_name    := btrim(coalesce(p_name, ''));
  p_phone   := btrim(coalesce(p_phone, ''));
  p_address := btrim(coalesce(p_address, ''));
  p_notes   := nullif(btrim(coalesce(p_notes, '')), '');

  if char_length(p_name) < 2 or char_length(p_name) > 120 then
    raise exception 'Nama penerima harus 2-120 karakter';
  end if;
  if p_phone !~ '^(\+62|62|0)8[0-9]{7,12}$' then
    raise exception 'Nomor telepon tidak valid (contoh: 081234567890)';
  end if;
  if char_length(p_address) < 10 or char_length(p_address) > 500 then
    raise exception 'Alamat harus 10-500 karakter';
  end if;
  if p_notes is not null and char_length(p_notes) > 500 then
    raise exception 'Catatan maksimal 500 karakter';
  end if;
  if p_payment_method not in ('bank_transfer', 'cod', 'simulated') then
    raise exception 'Metode pembayaran tidak valid';
  end if;

  select id into v_cart from public.carts where user_id = v_uid;
  if v_cart is null then
    raise exception 'Keranjang kosong';
  end if;

  -- Kunci baris varian yang dibeli, lalu validasi stok & hitung total dari harga DB
  for v_item in
    select ci.quantity, v.id as variant_id, v.size, v.color, v.stock,
           p.name, p.price, p.is_active
    from public.cart_items ci
    join public.product_variants v on v.id = ci.variant_id
    join public.products p on p.id = v.product_id
    where ci.cart_id = v_cart
    order by v.id
    for update of v
  loop
    if not v_item.is_active then
      raise exception 'Produk "%" sudah tidak tersedia', v_item.name;
    end if;
    if v_item.stock < v_item.quantity then
      raise exception 'Stok "%" ukuran % tidak mencukupi (tersisa %)',
        v_item.name, v_item.size, v_item.stock;
    end if;
    v_total := v_total + (v_item.price * v_item.quantity);
    v_count := v_count + 1;
  end loop;

  if v_count = 0 then
    raise exception 'Keranjang kosong';
  end if;

  -- Pembayaran simulasi langsung dianggap lunas (DEMO, tidak ada uang sungguhan)
  v_pay_st := case when p_payment_method = 'simulated' then 'paid' else 'pending' end;

  insert into public.orders (user_id, status, payment_method, payment_status,
                             recipient_name, phone, address, notes, total)
  values (v_uid, 'pending', p_payment_method, v_pay_st, p_name, p_phone, p_address, p_notes, v_total)
  returning id into v_order;

  insert into public.order_items (order_id, variant_id, product_name, size, color,
                                  unit_price, quantity, image_url)
  select v_order, v.id, p.name, v.size, v.color, p.price, ci.quantity,
         (select pi.url from public.product_images pi
           where pi.product_id = p.id
           order by pi.is_primary desc, pi.position asc limit 1)
  from public.cart_items ci
  join public.product_variants v on v.id = ci.variant_id
  join public.products p on p.id = v.product_id
  where ci.cart_id = v_cart;

  -- Kurangi stok
  update public.product_variants v
     set stock = v.stock - ci.quantity
    from public.cart_items ci
   where ci.cart_id = v_cart and ci.variant_id = v.id;

  insert into public.payments (order_id, method, amount, status, paid_at)
  values (v_order, p_payment_method, v_total, v_pay_st,
          case when v_pay_st = 'paid' then now() end);

  delete from public.cart_items where cart_id = v_cart;

  return v_order;
end $$;

-- ---------- internal: batalkan pesanan + kembalikan stok --------------------
create or replace function public.cancel_order_internal(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_pay text;
begin
  update public.product_variants v
     set stock = v.stock + oi.quantity
    from public.order_items oi
   where oi.order_id = p_order_id and oi.variant_id = v.id;

  select case when payment_status = 'paid' then 'refunded' else 'failed' end
    into v_pay from public.orders where id = p_order_id;

  update public.payments set status = v_pay where order_id = p_order_id;
  update public.orders
     set status = 'dibatalkan', payment_status = v_pay
   where id = p_order_id;
end $$;
revoke all on function public.cancel_order_internal(uuid) from public, anon, authenticated;

-- ---------- admin_update_order_status ---------------------------------------
create or replace function public.admin_update_order_status(p_order_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_old text;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat mengubah status pesanan';
  end if;
  if p_status not in ('pending', 'diproses', 'dikirim', 'selesai', 'dibatalkan') then
    raise exception 'Status tidak valid';
  end if;

  select status into v_old from public.orders where id = p_order_id for update;
  if v_old is null then
    raise exception 'Pesanan tidak ditemukan';
  end if;
  if v_old = p_status then
    return;
  end if;
  if v_old = 'dibatalkan' then
    raise exception 'Pesanan yang sudah dibatalkan tidak dapat diubah lagi';
  end if;

  if p_status = 'dibatalkan' then
    if v_old = 'selesai' then
      raise exception 'Pesanan yang sudah selesai tidak dapat dibatalkan';
    end if;
    perform public.cancel_order_internal(p_order_id);
  else
    update public.orders set status = p_status where id = p_order_id;
  end if;
end $$;

-- ---------- admin_confirm_payment (pembayaran manual) -----------------------
create or replace function public.admin_confirm_payment(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_status text;
  v_pay    text;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat mengonfirmasi pembayaran';
  end if;

  select status, payment_status into v_status, v_pay
    from public.orders where id = p_order_id for update;
  if v_status is null then
    raise exception 'Pesanan tidak ditemukan';
  end if;
  if v_status = 'dibatalkan' then
    raise exception 'Pesanan dibatalkan, pembayaran tidak dapat dikonfirmasi';
  end if;
  if v_pay = 'paid' then
    return;
  end if;

  update public.payments
     set status = 'paid', paid_at = now(), confirmed_by = auth.uid()
   where order_id = p_order_id;

  update public.orders
     set payment_status = 'paid',
         status = case when status = 'pending' then 'diproses' else status end
   where id = p_order_id;
end $$;

-- ---------- cancel_my_order (customer, hanya saat pending) ------------------
create or replace function public.cancel_my_order(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_owner  uuid;
  v_status text;
begin
  if auth.uid() is null then
    raise exception 'Silakan login terlebih dahulu';
  end if;
  select user_id, status into v_owner, v_status
    from public.orders where id = p_order_id for update;
  if v_owner is null or v_owner <> auth.uid() then
    raise exception 'Pesanan tidak ditemukan';
  end if;
  if v_status <> 'pending' then
    raise exception 'Hanya pesanan berstatus Pending yang dapat dibatalkan';
  end if;
  perform public.cancel_order_internal(p_order_id);
end $$;

-- ---------- Hak eksekusi ----------------------------------------------------
revoke all on function public.place_order(text, text, text, text, text) from public, anon;
revoke all on function public.admin_update_order_status(uuid, text)     from public, anon;
revoke all on function public.admin_confirm_payment(uuid)               from public, anon;
revoke all on function public.cancel_my_order(uuid)                     from public, anon;
grant execute on function public.place_order(text, text, text, text, text) to authenticated;
grant execute on function public.admin_update_order_status(uuid, text)     to authenticated;
grant execute on function public.admin_confirm_payment(uuid)               to authenticated;
grant execute on function public.cancel_my_order(uuid)                     to authenticated;
