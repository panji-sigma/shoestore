-- ============================================================================
-- ShoeStore - seed.sql : data contoh untuk demonstrasi
-- Aman dijalankan berulang (idempotent). Jalankan SETELAH migrasi 001-005.
--
-- Catatan gambar: produk contoh memakai ilustrasi bawaan (/shoes/*.svg di folder public)
-- karena foto produk sungguhan harus diunggah admin ke Supabase Storage.
-- Ganti lewat Admin -> Produk -> Edit -> Foto produk.
-- ============================================================================

-- ---------- Kategori ---------------------------------------------------------
insert into public.categories (name, slug, description) values
  ('Sneakers',      'sneakers',      'Sneakers gaya urban untuk aktivitas harian.'),
  ('Running Shoes', 'running-shoes', 'Ringan dan responsif untuk lari jarak dekat maupun jauh.'),
  ('Casual Shoes',  'casual-shoes',  'Santai dan nyaman untuk akhir pekan.'),
  ('Sport Shoes',   'sport-shoes',   'Stabil dan kuat untuk latihan dan olahraga tim.'),
  ('Formal Shoes',  'formal-shoes',  'Sepatu kulit klasik untuk kantor dan acara resmi.')
on conflict (slug) do nothing;

-- ---------- Produk -----------------------------------------------------------
with src (cat_slug, name, slug, description, price, featured) as (
  values
  ('sneakers', 'Aero Low Court', 'aero-low-court',
   'Sneakers low-top bergaya court klasik dengan upper kulit sintetis premium, sol karet tahan selip, dan insole empuk untuk dipakai seharian.', 899000, true),
  ('sneakers', 'Monolith High Top', 'monolith-high-top',
   'High-top monokrom dengan siluet tegas. Lapisan dalam breathable dan collar berbantalan untuk dukungan pergelangan kaki.', 1099000, false),
  ('running-shoes', 'Stride Pulse 2', 'stride-pulse-2',
   'Sepatu lari dengan midsole responsif dan upper mesh ringan. Cocok untuk latihan harian hingga lari 10K.', 1299000, true),
  ('running-shoes', 'Tempo Lite', 'tempo-lite',
   'Bobot sangat ringan dengan sirkulasi udara maksimal. Pilihan tepat untuk lari pagi dan interval.', 999000, false),
  ('casual-shoes', 'Harbor Loafer Canvas', 'harbor-loafer-canvas',
   'Loafer kanvas tanpa tali dengan jahitan rapi. Mudah dipadukan dari kemeja hingga kaus polos.', 649000, true),
  ('casual-shoes', 'Weekend Slip-On', 'weekend-slip-on',
   'Slip-on ringan dengan sol fleksibel dan bantalan tumit. Praktis untuk jalan santai.', 549000, false),
  ('sport-shoes', 'Arena Trainer', 'arena-trainer',
   'Sepatu latihan serbaguna dengan cengkeraman kuat dan stabilitas lateral untuk gym dan olahraga indoor.', 849000, false),
  ('sport-shoes', 'Pitch Control Futsal', 'pitch-control-futsal',
   'Sepatu futsal dengan sol gum non-marking dan area sentuh bola yang dilapis anti-gores.', 799000, false),
  ('formal-shoes', 'Oxford Classic Black', 'oxford-classic-black',
   'Oxford kulit hitam dengan konstruksi jahit Goodyear-style dan sol kulit. Elegan untuk acara resmi.', 1499000, true),
  ('formal-shoes', 'Derby Brown Leather', 'derby-brown-leather',
   'Derby kulit cokelat dengan finishing hand-brushed. Cocok untuk kantor dan semi-formal.', 1399000, false)
)
insert into public.products (category_id, name, slug, description, price, is_featured)
select c.id, s.name, s.slug, s.description, s.price, s.featured
from src s join public.categories c on c.slug = s.cat_slug
on conflict (slug) do nothing;

-- ---------- Gambar (ilustrasi bawaan; ganti dengan upload ke Storage) --------
insert into public.product_images (product_id, url, storage_path, is_primary, position)
select p.id,
       '/shoes/' || case c.slug
                      when 'sneakers' then 'sneakers'
                      when 'running-shoes' then 'running'
                      when 'casual-shoes' then 'casual'
                      when 'sport-shoes' then 'sport'
                      else 'formal'
                    end || '.svg',
       null, true, 0
from public.products p
join public.categories c on c.id = p.category_id
where not exists (select 1 from public.product_images pi where pi.product_id = p.id);

-- ---------- Varian: ukuran 39-44 x warna, stok bervariasi -------------------
with colors (slug, color) as (
  values
  ('aero-low-court', 'Putih'), ('aero-low-court', 'Hitam'),
  ('monolith-high-top', 'Hitam'), ('monolith-high-top', 'Abu-abu'),
  ('stride-pulse-2', 'Hitam'), ('stride-pulse-2', 'Oranye'),
  ('tempo-lite', 'Abu-abu'), ('tempo-lite', 'Putih'),
  ('harbor-loafer-canvas', 'Navy'), ('harbor-loafer-canvas', 'Krem'),
  ('weekend-slip-on', 'Hitam'), ('weekend-slip-on', 'Abu-abu'),
  ('arena-trainer', 'Hitam'), ('arena-trainer', 'Merah'),
  ('pitch-control-futsal', 'Putih'), ('pitch-control-futsal', 'Hitam'),
  ('oxford-classic-black', 'Hitam'),
  ('derby-brown-leather', 'Cokelat')
)
insert into public.product_variants (product_id, size, color, stock)
select p.id, sz::text, c.color,
       case when (sz + length(c.color)) % 9 = 0 then 0
            when (sz + length(p.slug)) % 7 = 0 then 3
            else 8 + ((sz * 5 + length(p.slug)) % 14) end
from colors c
join public.products p on p.slug = c.slug
cross join generate_series(39, 44) as sz
on conflict (product_id, size, color) do nothing;

-- ---------- (Opsional) Pesanan demo untuk grafik dashboard -------------------
-- Dibuat HANYA jika sudah ada minimal 1 akun customer (daftar dulu lewat website).
-- Pesanan ini tidak mengurangi stok (hanya data demonstrasi laporan).
do $$
declare
  v_user  uuid;
  v_order uuid;
  v_var   record;
  v_stat  text;
  i       int;
begin
  select id into v_user from public.profiles where role = 'customer' order by created_at limit 1;
  if v_user is null then
    raise notice 'Belum ada akun customer, pesanan demo dilewati.';
    return;
  end if;
  if exists (select 1 from public.orders where notes = 'DEMO-SEED') then
    return;
  end if;

  for i in 1..16 loop
    v_stat := (array['selesai', 'selesai', 'dikirim', 'diproses', 'pending'])[1 + (i % 5)];

    insert into public.orders (user_id, status, payment_method, payment_status,
                               recipient_name, phone, address, notes, total, created_at)
    values (v_user, v_stat, 'bank_transfer',
            case when v_stat = 'pending' then 'pending' else 'paid' end,
            'Pelanggan Demo', '081234567890', 'Jl. Contoh No. 1, Jakarta Selatan', 'DEMO-SEED', 0,
            now() - make_interval(days => i * 2 - 1, mins => i * 37))
    returning id into v_order;

    for v_var in
      select v.id, v.size, v.color, p.name, p.price,
             (select pi.url from public.product_images pi where pi.product_id = p.id limit 1) as image_url
      from public.product_variants v
      join public.products p on p.id = v.product_id
      where v.stock > 0
      order by random()
      limit 1 + (i % 2)
    loop
      insert into public.order_items (order_id, variant_id, product_name, size, color,
                                      unit_price, quantity, image_url)
      values (v_order, v_var.id, v_var.name, v_var.size, v_var.color,
              v_var.price, 1 + (i % 3), v_var.image_url);
    end loop;

    update public.orders
       set total = (select coalesce(sum(unit_price * quantity), 0) from public.order_items where order_id = v_order)
     where id = v_order;

    insert into public.payments (order_id, method, amount, status, paid_at)
    select o.id, o.payment_method, o.total, o.payment_status,
           case when o.payment_status = 'paid' then o.created_at end
    from public.orders o where o.id = v_order;
  end loop;
end $$;
