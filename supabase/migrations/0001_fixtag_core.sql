-- FixTag core schema. Run in Supabase SQL Editor or via Supabase migrations.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.appliances (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  public_id uuid not null unique default gen_random_uuid(), -- random, non-sequential QR identifier
  display_name text not null,
  category text not null,
  brand text,
  model text,
  serial_number text,
  room text,
  purchase_date date,
  warranty_end date,
  warranty_status text not null default 'unknown' check (warranty_status in ('unknown','active','expired')),
  warranty_evidence text not null default 'unverified' check (warranty_evidence in ('unverified','document_supported','partner_verified')),
  public_note text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.service_records (
  id uuid primary key default gen_random_uuid(),
  appliance_id uuid not null references public.appliances(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  entry_type text not null default 'owner' check (entry_type in ('owner','technician')),
  title text not null,
  details text not null,
  service_date date not null default current_date,
  technician_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.appliance_members (
  appliance_id uuid not null references public.appliances(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('family','tenant','technician','viewer')),
  created_at timestamptz not null default now(),
  primary key(appliance_id,user_id)
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  appliance_id uuid references public.appliances(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

create index if not exists appliances_owner_idx on public.appliances(owner_id);
create index if not exists appliances_public_id_idx on public.appliances(public_id);
create index if not exists service_records_appliance_idx on public.service_records(appliance_id,service_date desc);

alter table public.profiles enable row level security;
alter table public.appliances enable row level security;
alter table public.service_records enable row level security;
alter table public.appliance_members enable row level security;
alter table public.audit_events enable row level security;

create policy "profile owner reads own profile" on public.profiles for select to authenticated using (id=auth.uid());
create policy "profile owner inserts own profile" on public.profiles for insert to authenticated with check (id=auth.uid());
create policy "profile owner updates own profile" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());

create policy "owner manages appliances" on public.appliances for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
create policy "members read shared appliance" on public.appliances for select to authenticated using (exists(select 1 from public.appliance_members m where m.appliance_id=id and m.user_id=auth.uid()));
-- Public QR view is restricted to safe columns below; do not grant anon table-wide SELECT.
grant select (public_id,display_name,category,brand,model,is_active) on public.appliances to anon, authenticated;
create policy "public can read active QR-safe fields" on public.appliances for select to anon using (is_active=true);
grant select, insert, update, delete on public.profiles, public.appliances, public.service_records, public.appliance_members, public.audit_events to authenticated;

create policy "owner manages service records" on public.service_records for all to authenticated
using (exists(select 1 from public.appliances a where a.id=appliance_id and a.owner_id=auth.uid()))
with check (created_by=auth.uid() and exists(select 1 from public.appliances a where a.id=appliance_id and (a.owner_id=auth.uid() or exists(select 1 from public.appliance_members m where m.appliance_id=a.id and m.user_id=auth.uid() and m.role='technician'))));
create policy "members read service records" on public.service_records for select to authenticated
using (exists(select 1 from public.appliances a where a.id=appliance_id and (a.owner_id=auth.uid() or exists(select 1 from public.appliance_members m where m.appliance_id=a.id and m.user_id=auth.uid()))));

create policy "users see own memberships" on public.appliance_members for select to authenticated using (user_id=auth.uid());
create policy "owners manage memberships" on public.appliance_members for all to authenticated
using (exists(select 1 from public.appliances a where a.id=appliance_id and a.owner_id=auth.uid()))
with check (exists(select 1 from public.appliances a where a.id=appliance_id and a.owner_id=auth.uid()));
create policy "users read own audit events" on public.audit_events for select to authenticated
using (actor_id=auth.uid() or exists(select 1 from public.appliances a where a.id=appliance_id and a.owner_id=auth.uid()));

-- Private documents bucket. Bills must never be public.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('appliance-documents','appliance-documents',false,10485760,array['image/jpeg','image/png','application/pdf','image/webp'])
on conflict (id) do nothing;
create policy "authenticated owner uploads private appliance docs" on storage.objects for insert to authenticated
with check (bucket_id='appliance-documents' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "owner reads private appliance docs" on storage.objects for select to authenticated
using (bucket_id='appliance-documents' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "owner deletes private appliance docs" on storage.objects for delete to authenticated
using (bucket_id='appliance-documents' and (storage.foldername(name))[1]=auth.uid()::text);

-- Create profile after signup. The app can still function if a profile row is absent.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,full_name) values(new.id,new.raw_user_meta_data->>'full_name') on conflict(id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
