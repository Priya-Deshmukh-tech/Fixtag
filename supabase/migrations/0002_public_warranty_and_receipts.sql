-- FixTag migration 0002
-- Adds private receipt / appliance-photo metadata and closes the old direct
-- anonymous table grants. Migration 0003 adds the safe single-record QR lookup.

alter table public.appliances
  add column if not exists receipt_path text,
  add column if not exists receipt_ocr_text text,
  add column if not exists appliance_photo_path text;

-- Public QR scans must never query the appliances table directly.
-- Migration 0001 granted a limited set of columns to anon; revoke them here.
revoke select on table public.appliances from anon;
revoke select on table public.appliances from public;
revoke select (public_id, display_name, category, brand, model, is_active, public_note, warranty_end, warranty_status)
  on table public.appliances from anon;

-- Remove the abandoned scratch-off claim flow; FixTag is not using scratch-off codes.
drop function if exists public.claim_appliance(uuid, text);
alter table public.appliances drop column if exists claim_code_hash;
alter table public.appliances drop column if exists claimed_at;

-- Do not create an anonymous table/view endpoint here. Run migration 0003 next;
-- it installs get_public_appliance_qr(uuid), which returns only one matching
-- appliance label, category and warranty countdown (never the end date).
