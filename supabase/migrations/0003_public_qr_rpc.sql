-- FixTag migration 0003: avoid making a queryable public directory of every QR record.
-- The public scan can look up exactly one unguessable UUID and receives only an
-- appliance label, category and warranty countdown (never the raw warranty date).

-- Migration 0002 created a view that could be enumerated by an anonymous API caller.
-- Remove it and use a narrowly scoped function instead.
drop view if exists public.public_appliance_qr;

create or replace function public.get_public_appliance_qr(p_public_id uuid)
returns table (
  display_name text,
  category text,
  warranty_remaining_days integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    a.display_name,
    a.category,
    case
      when a.warranty_end is null then null
      else (a.warranty_end - current_date)::integer
    end as warranty_remaining_days
  from public.appliances as a
  where a.public_id = p_public_id
    and a.is_active = true
  limit 1;
$$;

revoke all on function public.get_public_appliance_qr(uuid) from public;
revoke all on function public.get_public_appliance_qr(uuid) from anon;
revoke all on function public.get_public_appliance_qr(uuid) from authenticated;
grant execute on function public.get_public_appliance_qr(uuid) to anon, authenticated;

-- Keep the base table private to anonymous callers.
revoke all on table public.appliances from anon;
revoke all on table public.appliances from public;
