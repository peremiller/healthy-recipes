-- Optional, only on the existing NourishPlan Supabase project, with approval.
-- Private storage and atomic monthly attempt cap; all writes are server-only.
create table if not exists public.nourish_dish_image_jobs (
 owner uuid not null, recipe_key text not null, status text not null check (status in ('pending','ready','failed')),
 created_at timestamptz not null default now(), image text, primary key (owner,recipe_key)
);
alter table public.nourish_dish_image_jobs enable row level security;
revoke all on public.nourish_dish_image_jobs from anon, authenticated;
create index if not exists nourish_dish_image_month on public.nourish_dish_image_jobs(created_at);
create or replace function public.nourish_dish_image(p_action text,p_owner uuid,p_key text,p_limit integer,p_image text default null)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare job public.nourish_dish_image_jobs%rowtype;
begin
 if p_owner is null or p_key !~ '^[0-9a-f]{64}$' or p_limit not between 1 and 100 then
   raise exception 'Invalid image request';
 end if;
 perform pg_advisory_xact_lock(908174025);
 select * into job from public.nourish_dish_image_jobs where owner=p_owner and recipe_key=p_key;
 if p_action='reserve' then
  if found then
   if job.status='ready' then return jsonb_build_object('status','ready','image',job.image); end if;
   if job.status='pending' and job.created_at < now()-interval '10 minutes' then
    update public.nourish_dish_image_jobs set status='failed' where owner=p_owner and recipe_key=p_key;
    return jsonb_build_object('status','failed');
   end if;
   return jsonb_build_object('status',job.status);
  end if;
  if (select count(*) from public.nourish_dish_image_jobs where created_at>=date_trunc('month',now() at time zone 'UTC') at time zone 'UTC')>=p_limit then
   return jsonb_build_object('status','budget');
  end if;
  insert into public.nourish_dish_image_jobs(owner,recipe_key,status) values(p_owner,p_key,'pending');
  return jsonb_build_object('status','reserved');
 elsif p_action='finish' and job.status='pending' and length(p_image) between 1000 and 2800000 and p_image ~ '^data:image/(jpeg|png|webp);base64,' then
  update public.nourish_dish_image_jobs set status='ready',image=p_image where owner=p_owner and recipe_key=p_key;
  return jsonb_build_object('status','ready');
 elsif p_action='fail' and job.status='pending' then
  update public.nourish_dish_image_jobs set status='failed' where owner=p_owner and recipe_key=p_key;
  return jsonb_build_object('status','failed');
 end if;
 return jsonb_build_object('status','invalid');
end;
$$;
revoke all on function public.nourish_dish_image(text,uuid,text,integer,text) from public, anon, authenticated;
grant execute on function public.nourish_dish_image(text,uuid,text,integer,text) to service_role;
