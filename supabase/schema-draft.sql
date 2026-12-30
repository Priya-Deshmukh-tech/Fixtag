-- STARTER DRAFT ONLY — review and threat-model before running.
-- This is NOT a complete production schema or a complete RLS policy set.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','technician','landlord')),
  display_name text,
  phone text,
  email text,
  created_at timestamptz not null default now()
);

create table public.appliances (
  id uuid primary key default gen_random_uuid(),
  qr_slug text not null unique,
  owner_id uuid not null references public.profiles(id),
  category text not null,
  brand text,
  model_number text,
  serial_number text,
  manufacture_year integer,
  purchase_date date,
  warranty_start date,
  warranty_end date,
  warranty_status text not null default 'unknown'
    check (warranty_status in ('active','expired','unknown')),
  bill_photo_path text,
  nameplate_photo_path text,
  notes text,
  location_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.service_entries (
  id uuid primary key default gen_random_uuid(),
  appliance_id uuid not null references public.appliances(id) on delete cascade,
  entry_type text not null check (entry_type in ('owner_note','technician_repair')),
  verification_status text not null default 'owner_reported'
    check (verification_status in ('owner_reported','technician_verified')),
  description text not null,
  cost numeric(10,2),
  service_date date not null,
  technician_name text,
  technician_phone text,
  photo_path text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.shares (
  id uuid primary key default gen_random_uuid(),
  appliance_id uuid not null references public.appliances(id) on delete cascade,
  shared_with_role text not null check (shared_with_role in ('technician','tenant','family_member')),
  token_hash text not null unique,
  expires_at timestamptz,
  revoked_at timestamptz,
  permissions jsonb not null default '{"read":true,"add_service":false,"edit":false}'::jsonb
);

create table public.qr_registry (
  slug text primary key,
  appliance_id uuid references public.appliances(id),
  status text not null check (status in ('unclaimed','claimed','revoked')),
  batch_id text,
  created_at timestamptz not null default now()
);

create table public.consent_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  consent_type text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

-- Before any production use:
-- 1) Enable RLS on every table.
-- 2) Add and test SELECT/INSERT/UPDATE/DELETE policies for each role.
-- 3) Create private Storage buckets with owner-scoped policies.
-- 4) Keep the service-role key server-only; never expose it to the browser.
-- 5) Implement share-token hashing, expiry and revocation checks server-side.
-- 6) Add audit logging, ownership transfer rules and backup/restore tests.
