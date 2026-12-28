-- Aggregate only completed orders belonging to the signed-in approved seller.
create function private.seller_sales_report()
returns jsonb language sql stable security definer set search_path = '' as $$
  with products as (
    select p.id, p.title, p.category, p.deleted_at is not null as removed
    from public.seller_products p
    join public.seller_applications a on a.user_id=p.seller_id
    where p.seller_id=(select auth.uid()) and a.status='approved'
      and p.category in ('drink','dessert')
  ), sales as (
    select o.product_id, to_char(o.paid_at at time zone 'Asia/Seoul','YYYY-MM') as month,
      count(*) as quantity, sum(o.amount) as revenue, max(o.paid_at) as latest
    from public.recipe_orders o join products p on p.id=o.product_id
    where o.paid_at is not null
    group by 1,2
  )
  select jsonb_build_object(
    'products',coalesce((select jsonb_agg(p order by p.title,p.id) from products p
      where not p.removed or exists(select from sales s where s.product_id=p.id)), '[]'::jsonb),
    'sales',coalesce((select jsonb_agg(s order by s.month desc,s.product_id) from sales s),'[]'::jsonb),
    'month',to_char(now() at time zone 'Asia/Seoul','YYYY-MM')
  )
$$;
revoke all on function private.seller_sales_report() from public,anon,authenticated;
grant execute on function private.seller_sales_report() to authenticated;

create function public.seller_sales_report()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.seller_sales_report()
$$;
revoke all on function public.seller_sales_report() from public,anon,authenticated;
grant execute on function public.seller_sales_report() to authenticated;
