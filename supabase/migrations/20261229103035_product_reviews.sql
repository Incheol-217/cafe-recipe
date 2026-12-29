create table public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.seller_products(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (
    char_length(body) between 1 and 1000
    -- Also reject Unicode whitespace recognized by String.trim() in a C locale.
    and body ~ '[^[:space:]\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]'
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (buyer_id, product_id)
);
create index product_reviews_by_product on public.product_reviews(product_id, created_at desc, id desc);

alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from public, anon, authenticated;
grant select, insert(buyer_id, product_id, rating, body), update(rating, body), delete
  on public.product_reviews to authenticated;

-- Only the author can access the underlying row. Keep deletion available after delisting.
create policy manage_own_review on public.product_reviews for all to authenticated
using (
  buyer_id = (select auth.uid())
  and (select auth.jwt())->'amr' @> '[{"method":"password"}]'::jsonb
)
with check (
  buyer_id = (select auth.uid())
  and (select auth.jwt())->'amr' @> '[{"method":"password"}]'::jsonb
  and exists (
    select 1 from public.purchased_products p
    where p.id = product_reviews.product_id and not p.delisted and p.category in ('drink','dessert')
  )
  and not exists (
    select 1 from public.seller_products p
    where p.id = product_reviews.product_id and p.seller_id = (select auth.uid())
  )
);

create function private.touch_product_review() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;
revoke all on function private.touch_product_review() from public, anon, authenticated;
create trigger touch_product_review before update on public.product_reviews
  for each row execute function private.touch_product_review();

-- A single read-only projection for both the list and the catalog aggregates.
-- Recheck payment and listing status on reads. Never expose the buyer ID or order.
create view private.published_product_reviews with (security_barrier = true) as
select r.id, r.product_id, r.rating, r.body, nullif(trim(m.nickname),'') as author_name,
       r.created_at, r.updated_at, coalesce(r.buyer_id = (select auth.uid()), false) as is_mine
from public.product_reviews r
join public.recipe_orders o on o.buyer_id = r.buyer_id and o.product_id = r.product_id
join public.seller_products p on p.id = r.product_id
join public.seller_applications s on s.user_id = p.seller_id
left join public.member_settings m on m.user_id = r.buyer_id
where o.paid_at is not null and p.seller_id <> r.buyer_id and s.status = 'approved'
  and p.deleted_at is null and p.category in ('drink','dessert');
revoke all on private.published_product_reviews from public, anon, authenticated;
grant select on private.published_product_reviews to anon, authenticated;

create view public.product_review_list with (security_invoker = true) as
select * from private.published_product_reviews;
revoke all on public.product_review_list from public, anon, authenticated;
grant select on public.product_review_list to anon, authenticated;

create or replace view public.product_catalog with (security_barrier = true) as
select p.id,p.title,p.category,p.price,p.description,p.created_at,
       coalesce(nullif(trim(m.nickname),''),'판매자') as seller_name,
       p.cover_path,p.hashtags,p.gallery_paths,
       case when m.avatar like 'data:image/jpeg;base64,%' then m.avatar end as seller_avatar,
       reviews.average_rating, coalesce(reviews.review_count, 0) as review_count
from public.seller_products p join public.seller_applications s on s.user_id=p.seller_id
left join public.member_settings m on m.user_id=p.seller_id
left join (
  select product_id, round(avg(rating), 1) as average_rating, count(*) as review_count
  from private.published_product_reviews group by product_id
) reviews on reviews.product_id = p.id
where s.status='approved' and p.deleted_at is null;
