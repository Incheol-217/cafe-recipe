-- Order-level view for the current approved seller only.
create function private.seller_sales_log(period text, category_filter text, page_number integer)
returns jsonb language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_agg(r order by r.seq),'[]'::jsonb)
 from (
   select p.id product_id, o.amount, o.paid_at,
          row_number() over (order by o.paid_at desc,o.id) seq,
          nullif(trim(m.nickname),'') nickname,
          case when nullif(trim(m.nickname),'') is null and nullif(trim(u.raw_user_meta_data->>'full_name'),'') is not null then
            left(trim(u.raw_user_meta_data->>'full_name'),1)||'**' end masked_name,
          o.buyer_id is null as withdrawn
   from public.recipe_orders o
   join public.seller_products p on p.id=o.product_id
   join public.seller_applications a on a.user_id=p.seller_id
   left join public.member_settings m on m.user_id=o.buyer_id
   left join auth.users u on u.id=o.buyer_id
   where p.seller_id=(select auth.uid()) and a.status='approved'
     and p.category in ('drink','dessert') and o.paid_at is not null
     and (category_filter='' or p.category=category_filter)
     and (period='' or to_char(o.paid_at at time zone 'Asia/Seoul','YYYY-MM')=period)
   order by o.paid_at desc,o.id
   limit 10 offset greatest(page_number::bigint-1,0)*10
 ) r
$$;
revoke all on function private.seller_sales_log(text,text,integer) from public,anon,authenticated;
grant execute on function private.seller_sales_log(text,text,integer) to authenticated;

create function public.seller_sales_log(period text, category_filter text, page_number integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select private.seller_sales_log(period,category_filter,page_number)
$$;
revoke all on function public.seller_sales_log(text,text,integer) from public,anon,authenticated;
grant execute on function public.seller_sales_log(text,text,integer) to authenticated;
