alter table public.projek
  add column if not exists data jsonb not null default '{}'::jsonb,
  add column if not exists diubah timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'projek_data_object_check'
      and conrelid = 'public.projek'::regclass
  ) then
    alter table public.projek
      add constraint projek_data_object_check
      check (jsonb_typeof(data) = 'object');
  end if;
end
$$;
