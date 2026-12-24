-- NourishPlan's separately enrolled, single-owner, free/included image queue.
-- No changes to other project tables, authentication settings, or billing.
begin;
create schema if not exists nourishplan_image_private;
revoke all on schema nourishplan_image_private from public, anon, authenticated;
create table if not exists nourishplan_image_private.enrollment (
 singleton boolean primary key default true check(singleton),
 code_hash text check(code_hash is null or code_hash ~ '^[0-9a-f]{64}$'),
 owner uuid,
 paired_at timestamptz
);
revoke all on nourishplan_image_private.enrollment from public, anon, authenticated;

create table if not exists public.nourishplan_included_image_queue (
 request_hash text primary key check(request_hash ~ '^[0-9a-f]{64}$'),
 owner uuid not null,
 recipe_id text not null check(length(recipe_id) between 1 and 128),
 request_key text not null check(length(request_key) between 10 and 15000),
 recipe_name text not null check(length(recipe_name) between 1 and 120),
 status text not null default 'pending' check(status in ('pending','processing','ready','cancelled')),
 image text check(image is null or (length(image) between 1000 and 260000 and image ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$')),
 lease_token uuid,
 lease_until timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check ((status='ready' and image is not null) or (status<>'ready' and image is null))
);
alter table public.nourishplan_included_image_queue enable row level security;
revoke all on public.nourishplan_included_image_queue from public, anon, authenticated;
grant select on public.nourishplan_included_image_queue to authenticated;
drop policy if exists nourishplan_image_owner_read on public.nourishplan_included_image_queue;
create policy nourishplan_image_owner_read on public.nourishplan_included_image_queue for select to authenticated
 using ((select auth.uid())=owner);
create index if not exists nourishplan_image_queue_status_idx on public.nourishplan_included_image_queue(status,created_at);
create index if not exists nourishplan_image_queue_owner_idx on public.nourishplan_included_image_queue(owner);

-- Exposed RPCs are definer only to access unexposed enrollment and narrowly
-- grant authenticated submissions. Fixed search path and explicit owner checks.
create or replace function public.nourishplan_image_pair(p_code text)
returns boolean language plpgsql security definer set search_path='' as $$
declare current_owner uuid := auth.uid(); record_row nourishplan_image_private.enrollment%rowtype;
begin
 if current_owner is null then return false; end if;
 select * into record_row from nourishplan_image_private.enrollment where singleton for update;
 if not found then return false; end if;
 if record_row.owner=current_owner then return true; end if;
 if record_row.owner is not null or p_code is null or p_code !~ '^[0-9a-f]{48}$' or record_row.code_hash is null then return false; end if;
 if pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_code,'UTF8')),'hex')<>record_row.code_hash then return false; end if;
 update nourishplan_image_private.enrollment set owner=current_owner,code_hash=null,paired_at=pg_catalog.now() where singleton;
 return true;
end $$;
create or replace function public.nourishplan_image_paired()
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from nourishplan_image_private.enrollment where singleton and owner=auth.uid())
$$;
create or replace function public.nourishplan_image_enqueue(p_recipe_id text,p_request_key text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare current_owner uuid := auth.uid(); key_hash text; payload jsonb; dish jsonb; current_status text;
begin
 if current_owner is null or not exists(select 1 from nourishplan_image_private.enrollment where singleton and owner=current_owner) then
  return pg_catalog.jsonb_build_object('status','not-paired'); end if;
 if p_recipe_id is null or length(p_recipe_id) not between 1 and 128 or p_request_key is null or length(p_request_key) not between 10 and 15000 then
  return pg_catalog.jsonb_build_object('status','invalid'); end if;
 begin payload:=p_request_key::jsonb; exception when others then return pg_catalog.jsonb_build_object('status','invalid'); end;
 if pg_catalog.jsonb_typeof(payload)<>'array' or pg_catalog.jsonb_array_length(payload)<>2 or payload->0<>'1'::jsonb then return pg_catalog.jsonb_build_object('status','invalid'); end if;
 dish:=payload->1;
 if pg_catalog.jsonb_typeof(dish) is distinct from 'object' or length(coalesce(dish->>'name','')) not between 1 and 120 or pg_catalog.jsonb_typeof(dish->'ingredients') is distinct from 'array' or pg_catalog.jsonb_typeof(dish->'steps') is distinct from 'array' then return pg_catalog.jsonb_build_object('status','invalid'); end if;
 if pg_catalog.jsonb_array_length(dish->'ingredients') not between 1 and 30 or pg_catalog.jsonb_array_length(dish->'steps') not between 1 and 20 then return pg_catalog.jsonb_build_object('status','invalid'); end if;
 key_hash:=pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_request_key,'UTF8')),'hex');
 perform pg_catalog.pg_advisory_xact_lock(908174026);
 select status into current_status from public.nourishplan_included_image_queue where request_hash=key_hash and owner=current_owner;
 if found then
  if current_status='cancelled' then return pg_catalog.jsonb_build_object('status','cancelled','request_hash',key_hash); end if;
  return pg_catalog.jsonb_build_object('status',current_status,'request_hash',key_hash);
 end if;
 -- Fixed queue capacity, plus bounded image/recipe payloads, to preserve free storage.
 if (select count(*) from public.nourishplan_included_image_queue)>=100 then return pg_catalog.jsonb_build_object('status','capacity'); end if;
 insert into public.nourishplan_included_image_queue(request_hash,owner,recipe_id,request_key,recipe_name)
 values(key_hash,current_owner,p_recipe_id,p_request_key,dish->>'name')
 on conflict(request_hash) do nothing;
 select status into current_status from public.nourishplan_included_image_queue where request_hash=key_hash and owner=current_owner;
 return pg_catalog.jsonb_build_object('status',coalesce(current_status,'unavailable'),'request_hash',key_hash);
end $$;
create or replace function public.nourishplan_image_cancel(p_request_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
declare current_owner uuid := auth.uid();
begin
 if current_owner is null or not exists(select 1 from nourishplan_image_private.enrollment where singleton and owner=current_owner) then return false; end if;
 update public.nourishplan_included_image_queue set status='cancelled',lease_token=null,lease_until=null,updated_at=pg_catalog.now()
 where request_hash=p_request_hash and owner=current_owner and status in ('pending','processing');
 return found;
end $$;
-- Delete only exact user-owned cancelled/ready queue items, never pending
-- work without cancellation, and never touch any unrelated table.
create or replace function public.nourishplan_image_remove(p_request_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
declare current_owner uuid := auth.uid();
begin
 if current_owner is null or not exists(select 1 from nourishplan_image_private.enrollment where singleton and owner=current_owner) then return false; end if;
 delete from public.nourishplan_included_image_queue where request_hash=p_request_hash and owner=current_owner and status in ('cancelled','ready');
 return found;
end $$;
revoke all on function public.nourishplan_image_pair(text),public.nourishplan_image_paired(),public.nourishplan_image_enqueue(text,text),public.nourishplan_image_cancel(text),public.nourishplan_image_remove(text) from public, anon, authenticated;
grant execute on function public.nourishplan_image_pair(text),public.nourishplan_image_paired(),public.nourishplan_image_enqueue(text,text),public.nourishplan_image_cancel(text),public.nourishplan_image_remove(text) to authenticated;
commit;
