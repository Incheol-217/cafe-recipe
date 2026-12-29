-- Run with psql -v ON_ERROR_STOP=1 on a local migrated database.
begin;
do $test$
declare
  seller uuid := gen_random_uuid();
  buyer uuid := gen_random_uuid();
  second_buyer uuid := gen_random_uuid();
  product uuid := gen_random_uuid();
  review uuid;
  claims jsonb := '{"amr":[{"method":"password"}]}';
  invalid record;
begin
  insert into auth.users(id) values(seller),(buyer),(second_buyer);
  insert into public.member_settings(user_id,nickname) values(buyer,'Tester');
  insert into public.seller_applications(user_id,seller_type,terms_version,status)
    values(seller,'individual','application-v1','approved');
  insert into public.seller_products(id,seller_id,title,category,price,description,recipe_path)
    values(product,seller,'test','drink',5000,'test',product::text||'.pdf');
  insert into public.recipe_orders(buyer_id,product_id,amount,paid_at,payment_key) values
    (buyer,product,5000,now(),gen_random_uuid()::text),
    (seller,product,5000,now(),gen_random_uuid()::text),
    (second_buyer,product,5000,null,gen_random_uuid()::text);

  set local role authenticated;
  if not exists(select from public.product_catalog where id=product and review_count=0 and average_rating is null)
  then raise exception 'Incorrect empty rating'; end if;
  for invalid in select * from (values
    (seller,seller,claims,'self-review'),
    (second_buyer,second_buyer,claims,'unpaid order'),
    (buyer,second_buyer,claims,'impersonation'),
    (buyer,buyer,'{}'::jsonb,'session without password')
  ) attempts(actor,author,session_claims,reason) loop
    perform set_config('request.jwt.claims',(invalid.session_claims || jsonb_build_object('sub',invalid.actor))::text,true);
    begin
      insert into public.product_reviews(product_id,buyer_id,rating,body) values(product,invalid.author,5,'test');
      raise exception 'Accepted %', invalid.reason;
    exception when insufficient_privilege then null;
    end;
  end loop;

  perform set_config('request.jwt.claims',(claims || jsonb_build_object('sub',buyer))::text,true);
  for invalid in select * from (values
    (0,'bad'),(6,'bad'),(3,E' \n\t'),(4,E'\u3000'),(5,repeat('a',1001))
  ) attempts(score,content) loop
    begin
      insert into public.product_reviews(product_id,buyer_id,rating,body) values(product,buyer,invalid.score,invalid.content);
      raise exception 'Accepted invalid rating or body';
    exception when check_violation then null;
    end;
  end loop;
  insert into public.product_reviews(product_id,buyer_id,rating,body) values(product,buyer,5,'great') returning id into review;
  begin
    insert into public.product_reviews(product_id,buyer_id,rating,body) values(product,buyer,2,'duplicate');
    raise exception 'Accepted duplicate';
  exception when unique_violation then null;
  end;
  update public.product_reviews set rating=4,body='updated' where id=review;
  if not exists(select from public.product_review_list where id=review and is_mine
      and rating=4 and body='updated' and updated_at>created_at)
  then raise exception 'Failed to edit own review'; end if;
  if has_column_privilege('authenticated','public.product_reviews','buyer_id','update')
    or has_column_privilege('authenticated','public.product_reviews','product_id','update')
    or has_column_privilege('authenticated','public.product_reviews','created_at','insert,update')
    or has_column_privilege('authenticated','public.product_reviews','updated_at','insert,update')
  then raise exception 'Can change review ownership or timestamps'; end if;

  reset role;
  update public.recipe_orders set paid_at=now() where buyer_id=second_buyer and product_id=product;
  set local role authenticated;
  perform set_config('request.jwt.claims',(claims || jsonb_build_object('sub',second_buyer))::text,true);
  if exists(select id from public.product_reviews where id=review)
  then raise exception 'Another buyer can see private review data'; end if;
  update public.product_reviews set body='overwritten' where id=review;
  if found then raise exception 'Another buyer can edit review'; end if;
  delete from public.product_reviews where id=review;
  if found then raise exception 'Another buyer can delete review'; end if;
  insert into public.product_reviews(product_id,buyer_id,rating,body) values(product,second_buyer,1,'poor');

  set local role anon;
  perform set_config('request.jwt.claims','{}',true);
  if has_any_column_privilege('anon','public.product_reviews','select,insert,update')
    or has_table_privilege('anon','public.product_reviews','delete')
    or exists(select from information_schema.columns where table_schema='public'
      and table_name='product_review_list' and column_name='buyer_id')
    or not exists(select from public.product_review_list where id=review and not is_mine and author_name='Tester')
    or not exists(select from public.product_catalog where id=product and review_count=2 and average_rating=2.5)
  then raise exception 'Incorrect public review access or average'; end if;

  set local role authenticated;
  perform set_config('request.jwt.claims',(claims || jsonb_build_object('sub',buyer))::text,true);
  delete from public.product_reviews where id=review;
  if not exists(select from public.product_catalog where id=product and review_count=1 and average_rating=1)
  then raise exception 'Incorrect rating after removal'; end if;
  reset role;
  update public.recipe_orders set paid_at=null where buyer_id=second_buyer and product_id=product;
  if exists(select from public.product_review_list where product_id=product)
    or not exists(select from public.product_catalog where id=product and review_count=0 and average_rating is null)
  then raise exception 'Unpaid review still counted'; end if;
  update public.recipe_orders set paid_at=now() where buyer_id=second_buyer and product_id=product;
  update public.seller_products set deleted_at=now() where id=product;
  if exists(select from public.product_review_list where product_id=product)
  then raise exception 'Delisted product reviews still public'; end if;
  set local role authenticated;
  begin
    insert into public.product_reviews(product_id,buyer_id,rating,body) values(product,buyer,5,'late');
    raise exception 'Accepted review for delisted product';
  exception when insufficient_privilege then null;
  end;
end $test$;
rollback;
