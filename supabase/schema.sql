create table if not exists public.entities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null,
  status text not null default 'Active',
  jurisdiction text not null default 'Delaware',
  established_date date,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid references public.entities(id) on delete set null,
  name text not null,
  asset_type text not null,
  status text not null default 'Active',
  current_value numeric not null default 0,
  initial_value numeric,
  agreement_url text,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.portfolio_values (
  id uuid primary key default gen_random_uuid(),
  as_of date not null,
  total_value numeric not null
);


create index if not exists idx_assets_entity_id on public.assets(entity_id);
create index if not exists idx_assets_status on public.assets(status);
create index if not exists idx_assets_type on public.assets(asset_type);
create index if not exists idx_assets_name on public.assets using gin(to_tsvector('english', name));
create index if not exists idx_entities_status on public.entities(status);
create index if not exists idx_entities_type on public.entities(type);
create index if not exists idx_entities_name on public.entities using gin(to_tsvector('english', name));

alter table public.entities enable row level security;
alter table public.assets enable row level security;
alter table public.portfolio_values enable row level security;

create policy "Allow all operations on entities" on public.entities for all using (true);
create policy "Allow all operations on assets" on public.assets for all using (true);
create policy "Allow all operations on portfolio_values" on public.portfolio_values for all using (true);

insert into public.entities (name, type, status, jurisdiction, established_date, notes)
values
  ('Goldmount Holdings LLC', 'Limited Liability Company', 'Active', 'Delaware', '2023-05-20', 'Primary investment vehicle'),
  ('Advani Capital LP', 'Limited Partnership', 'Active', 'Delaware', '2023-03-15', 'Fund management entity'),
  ('Advani Holdings LLC', 'Limited Liability Company', 'Active', 'Delaware', '2023-01-10', 'Family holding company'),
  ('Sharding Labs LLC', 'Limited Liability Company', 'Active', 'Delaware', '2023-08-10', 'Technology investment entity')
on conflict do nothing;

insert into public.assets (entity_id, name, asset_type, status, current_value, initial_value, agreement_url, notes)
select 
  e.id,
  'Momentus',
  'SAFE',
  'Sold',
  1000000,
  800000,
  'https://example.com/agreement1',
  'Space technology investment'
from public.entities e where e.name = 'Goldmount Holdings LLC'
on conflict do nothing;

insert into public.assets (entity_id, name, asset_type, status, current_value, initial_value, agreement_url, notes)
select 
  e.id,
  'Nabis',
  'SPV interest',
  'Active',
  400000,
  350000,
  'https://example.com/agreement2',
  'Cannabis distribution platform'
from public.entities e where e.name = 'Goldmount Holdings LLC'
on conflict do nothing;

insert into public.assets (entity_id, name, asset_type, status, current_value, initial_value, agreement_url, notes)
select 
  e.id,
  'TechCorp Series A',
  'Equity',
  'Active',
  500000,
  400000,
  'https://example.com/agreement3',
  'Early stage tech company'
from public.entities e where e.name = 'Advani Capital LP'
on conflict do nothing;

insert into public.portfolio_values (as_of, total_value)
values
  (date_trunc('month', now()) - interval '5 months', 2800000),
  (date_trunc('month', now()) - interval '4 months', 3000000),
  (date_trunc('month', now()) - interval '3 months', 3200000),
  (date_trunc('month', now()) - interval '2 months', 3500000),
  (date_trunc('month', now()) - interval '1 months', 3600000),
  (date_trunc('month', now()), 3800000)
on conflict do nothing;


