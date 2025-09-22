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

create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  borrower text not null,
  outstanding_amount numeric not null,
  original_amount numeric not null,
  interest_rate numeric not null,
  due_date date not null,
  status text not null default 'Current',
  last_payment_date date,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.distributions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null,
  amount numeric not null,
  status text not null default 'Active',
  date date not null,
  description text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.real_estate (
  id uuid primary key default gen_random_uuid(),
  address text not null,
  location text not null,
  status text not null default 'Active',
  estimated_price_aud numeric,
  estimated_price_usd numeric,
  heathers_share numeric not null default 100,
  property_type text,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.rentals (
  id uuid primary key default gen_random_uuid(),
  property_name text not null,
  location text not null,
  rental_type text not null,
  amount numeric not null,
  frequency text not null default 'Monthly',
  status text not null default 'Active',
  tenant text,
  next_payment_date date,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);


create index if not exists idx_assets_entity_id on public.assets(entity_id);
create index if not exists idx_assets_status on public.assets(status);
create index if not exists idx_assets_type on public.assets(asset_type);
create index if not exists idx_assets_name on public.assets using gin(to_tsvector('english', name));
create index if not exists idx_entities_status on public.entities(status);
create index if not exists idx_entities_type on public.entities(type);
create index if not exists idx_entities_name on public.entities using gin(to_tsvector('english', name));
create index if not exists idx_loans_status on public.loans(status);
create index if not exists idx_loans_borrower on public.loans using gin(to_tsvector('english', borrower));
create index if not exists idx_distributions_status on public.distributions(status);
create index if not exists idx_distributions_type on public.distributions(type);
create index if not exists idx_distributions_name on public.distributions using gin(to_tsvector('english', name));
create index if not exists idx_real_estate_status on public.real_estate(status);
create index if not exists idx_real_estate_location on public.real_estate(location);
create index if not exists idx_real_estate_address on public.real_estate using gin(to_tsvector('english', address));
create index if not exists idx_rentals_status on public.rentals(status);
create index if not exists idx_rentals_location on public.rentals(location);
create index if not exists idx_rentals_property_name on public.rentals using gin(to_tsvector('english', property_name));

alter table public.entities enable row level security;
alter table public.assets enable row level security;
alter table public.portfolio_values enable row level security;
alter table public.loans enable row level security;
alter table public.distributions enable row level security;
alter table public.real_estate enable row level security;
alter table public.rentals enable row level security;

create policy "Allow all operations on entities" on public.entities for all using (true);
create policy "Allow all operations on assets" on public.assets for all using (true);
create policy "Allow all operations on portfolio_values" on public.portfolio_values for all using (true);
create policy "Allow all operations on loans" on public.loans for all using (true);
create policy "Allow all operations on distributions" on public.distributions for all using (true);
create policy "Allow all operations on real_estate" on public.real_estate for all using (true);
create policy "Allow all operations on rentals" on public.rentals for all using (true);

