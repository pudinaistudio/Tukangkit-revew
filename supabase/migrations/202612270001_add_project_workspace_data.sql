alter table public.projek
  add column if not exists data jsonb not null default '{}'::jsonb,
  add column if not exists diubah timestamptz not null default now();

alter table public.projek
  add constraint projek_data_object_check
  check (jsonb_typeof(data) = 'object');
