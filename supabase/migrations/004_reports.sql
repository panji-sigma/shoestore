-- ============================================================================
-- ShoeStore - 004: Fungsi statistik dashboard & laporan penjualan (khusus admin)
--
-- Definisi pendapatan: pesanan dengan payment_status = 'paid' DAN status <> 'dibatalkan'.
-- Zona waktu laporan: Asia/Jakarta.
-- ============================================================================

create or replace function public.dashboard_stats()
returns json language plpgsql stable security definer set search_path = public as $$
declare
  v json;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin';
  end if;

  select json_build_object(
    'total_products',   (select count(*) from public.products),
    'total_customers',  (select count(*) from public.profiles where role = 'customer'),
    'total_orders',     (select count(*) from public.orders),
    'total_revenue',    (select coalesce(sum(total), 0) from public.orders
                          where payment_status = 'paid' and status <> 'dibatalkan'),
    'total_stock',      (select coalesce(sum(stock), 0) from public.product_variants),
    'variants_ok',      (select count(*) from public.product_variants where stock > 5),
    'variants_low',     (select count(*) from public.product_variants where stock between 1 and 5),
    'variants_out',     (select count(*) from public.product_variants where stock = 0)
  ) into v;
  return v;
end $$;

create or replace function public.report_summary(p_from date, p_to date)
returns json language plpgsql stable security definer set search_path = public as $$
declare
  v json;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin';
  end if;

  select json_build_object(
    'total_sales',  coalesce(sum(o.total), 0),
    'transactions', count(*),
    'items_sold',   coalesce(sum((select sum(oi.quantity) from public.order_items oi
                                   where oi.order_id = o.id)), 0)
  ) into v
  from public.orders o
  where o.payment_status = 'paid' and o.status <> 'dibatalkan'
    and o.created_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
    and o.created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Jakarta');
  return v;
end $$;

create or replace function public.report_sales_series(p_from date, p_to date, p_group text default 'day')
returns table (period date, orders bigint, revenue numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya admin';
  end if;
  if p_group not in ('day', 'month') then
    raise exception 'p_group harus day atau month';
  end if;

  return query
  select date_trunc(p_group, o.created_at at time zone 'Asia/Jakarta')::date as period,
         count(*)::bigint as orders,
         coalesce(sum(o.total), 0)::numeric as revenue
  from public.orders o
  where o.payment_status = 'paid' and o.status <> 'dibatalkan'
    and o.created_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
    and o.created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Jakarta')
  group by 1
  order by 1;
end $$;

create or replace function public.report_top_products(p_from date, p_to date, p_limit int default 5)
returns table (product_name text, quantity bigint, revenue numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya admin';
  end if;

  return query
  select oi.product_name,
         sum(oi.quantity)::bigint as quantity,
         sum(oi.unit_price * oi.quantity)::numeric as revenue
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  where o.payment_status = 'paid' and o.status <> 'dibatalkan'
    and o.created_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
    and o.created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Jakarta')
  group by oi.product_name
  order by 2 desc, 3 desc
  limit greatest(p_limit, 1);
end $$;

revoke all on function public.dashboard_stats()                         from public, anon;
revoke all on function public.report_summary(date, date)               from public, anon;
revoke all on function public.report_sales_series(date, date, text)    from public, anon;
revoke all on function public.report_top_products(date, date, int)     from public, anon;
grant execute on function public.dashboard_stats()                      to authenticated;
grant execute on function public.report_summary(date, date)            to authenticated;
grant execute on function public.report_sales_series(date, date, text) to authenticated;
grant execute on function public.report_top_products(date, date, int)  to authenticated;
