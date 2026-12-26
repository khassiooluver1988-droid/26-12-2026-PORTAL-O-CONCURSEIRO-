create table public.enem_med_orders (
  id uuid primary key default gen_random_uuid(),
  access_hash text not null unique check (access_hash ~ '^[0-9a-f]{64}$'),
  full_name text not null check (length(full_name) between 2 and 120),
  email text not null check (length(email) between 5 and 254),
  phone text not null check (phone ~ '^[0-9]{10,13}$'),
  amount_cents integer not null default 499 check (amount_cents=499),
  status text not null default 'pending' check (status in ('pending','submitted','paid','cancelled')),
  payment_reference text unique check (payment_reference is null or payment_reference ~ '^E[A-Za-z0-9]{31}$'),
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  constraint enem_med_reference_required check (status not in ('submitted','paid') or payment_reference is not null)
);
alter table public.enem_med_orders enable row level security;
revoke all on table public.enem_med_orders from public, anon, authenticated;
grant select, insert, update, delete on table public.enem_med_orders to service_role;
create index enem_med_orders_email_created_idx on public.enem_med_orders (email, created_at desc);
create index enem_med_orders_status_created_idx on public.enem_med_orders (status,created_at desc);
comment on table public.enem_med_orders is 'Pedidos ENEM MED: altere status para paid somente após conferir valor e ID E2E no extrato bancário. Dados privados; acesso por token aleatório armazenado como hash.';
