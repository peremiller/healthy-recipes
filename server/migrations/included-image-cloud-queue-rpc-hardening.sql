-- Move privileged logic out of the exposed Data API schema. Public RPCs are
-- SECURITY INVOKER wrappers; internal helpers still verify the enrolled owner.
begin;
alter table nourishplan_image_private.enrollment enable row level security;
alter function public.nourishplan_image_pair(text) set schema nourishplan_image_private;
alter function public.nourishplan_image_paired() set schema nourishplan_image_private;
alter function public.nourishplan_image_enqueue(text,text) set schema nourishplan_image_private;
alter function public.nourishplan_image_cancel(text) set schema nourishplan_image_private;
alter function public.nourishplan_image_remove(text) set schema nourishplan_image_private;
grant usage on schema nourishplan_image_private to authenticated;
revoke all on nourishplan_image_private.enrollment from public, anon, authenticated;
revoke all on function nourishplan_image_private.nourishplan_image_pair(text),nourishplan_image_private.nourishplan_image_paired(),nourishplan_image_private.nourishplan_image_enqueue(text,text),nourishplan_image_private.nourishplan_image_cancel(text),nourishplan_image_private.nourishplan_image_remove(text) from public, anon, authenticated;
grant execute on function nourishplan_image_private.nourishplan_image_pair(text),nourishplan_image_private.nourishplan_image_paired(),nourishplan_image_private.nourishplan_image_enqueue(text,text),nourishplan_image_private.nourishplan_image_cancel(text),nourishplan_image_private.nourishplan_image_remove(text) to authenticated;
create function public.nourishplan_image_pair(p_code text) returns boolean language sql security invoker set search_path='' as $$select nourishplan_image_private.nourishplan_image_pair(p_code)$$;
create function public.nourishplan_image_paired() returns boolean language sql stable security invoker set search_path='' as $$select nourishplan_image_private.nourishplan_image_paired()$$;
create function public.nourishplan_image_enqueue(p_recipe_id text,p_request_key text) returns jsonb language sql security invoker set search_path='' as $$select nourishplan_image_private.nourishplan_image_enqueue(p_recipe_id,p_request_key)$$;
create function public.nourishplan_image_cancel(p_request_hash text) returns boolean language sql security invoker set search_path='' as $$select nourishplan_image_private.nourishplan_image_cancel(p_request_hash)$$;
create function public.nourishplan_image_remove(p_request_hash text) returns boolean language sql security invoker set search_path='' as $$select nourishplan_image_private.nourishplan_image_remove(p_request_hash)$$;
revoke all on function public.nourishplan_image_pair(text),public.nourishplan_image_paired(),public.nourishplan_image_enqueue(text,text),public.nourishplan_image_cancel(text),public.nourishplan_image_remove(text) from public, anon, authenticated;
grant execute on function public.nourishplan_image_pair(text),public.nourishplan_image_paired(),public.nourishplan_image_enqueue(text,text),public.nourishplan_image_cancel(text),public.nourishplan_image_remove(text) to authenticated;
commit;
