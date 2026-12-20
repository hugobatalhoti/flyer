-- Flyer: esquema inicial. Rode no SQL Editor do Supabase (ou com a CLI).

create extension if not exists pgcrypto;

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- Perfis: os dois usuários. O 1º a ser criado é "hugo", o 2º é "cecilia".
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  person text not null unique check (person in ('hugo','cecilia')),
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare qtd int; pessoa text;
begin
  select count(*) into qtd from public.profiles;
  if qtd >= 2 then return new; end if;
  pessoa := case when qtd = 0 then 'hugo' else 'cecilia' end;
  insert into public.profiles (id, person, name)
  values (new.id, pessoa, case when pessoa = 'hugo' then 'Hugo' else 'Cecília' end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Só quem tem perfil (os dois usuários) é "membro".
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid())
$$;

create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  place text not null,
  country_code text not null,
  latitude double precision,
  longitude double precision,
  ideal_season text not null default '',
  estimated_budget numeric(12,2),
  notes text not null default '',
  status text not null default 'sonho' check (status in ('sonho','planejando','reservado','visitado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  place text not null,
  country_code text not null,
  latitude double precision,
  longitude double precision,
  destination_id uuid references public.destinations(id) on delete set null,
  start_date date not null,
  end_date date not null,
  budget numeric(12,2) not null default 0,
  currency text not null default 'BRL',
  status text not null default 'planejando' check (status in ('planejando','reservada','concluida')),
  approx_total numeric(12,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  amount numeric(14,2) not null,
  currency text not null default 'BRL',
  exchange_rate numeric(18,8) not null default 1,
  category text not null check (category in ('locomocao','hospedagem','alimentacao','passeios','compras','outros')),
  spent_on date not null,
  description text not null default '',
  paid_by text not null check (paid_by in ('hugo','cecilia')),
  share_hugo numeric(5,2) not null default 50 check (share_hugo between 0 and 100),
  receipt_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade,
  from_person text not null check (from_person in ('hugo','cecilia')),
  to_person text not null check (to_person in ('hugo','cecilia')),
  amount numeric(14,2) not null,
  paid_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind text not null check (kind in ('financeira_viagem','financeira_geral','quantidade')),
  target_amount numeric(14,2),
  target_quantity integer,
  deadline date,
  year integer,
  trip_id uuid references public.trips(id) on delete cascade,
  destination_id uuid references public.destinations(id) on delete cascade,
  status text not null default 'ativa' check (status in ('ativa','concluida','arquivada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.goal_contributions (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  amount numeric(14,2) not null,
  contributed_on date not null,
  person text not null check (person in ('hugo','cecilia')),
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.price_watches (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid not null references public.destinations(id) on delete cascade,
  label text not null default '',
  origin text not null,
  destination_code text not null,
  window_start date not null,
  window_end date not null,
  target_price numeric(12,2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.price_logs (
  id uuid primary key default gen_random_uuid(),
  watch_id uuid not null references public.price_watches(id) on delete cascade,
  observed_on date not null,
  price numeric(12,2) not null,
  airline text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  text text not null,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  day date not null,
  text text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.expenses (trip_id);
create index on public.settlements (trip_id);
create index on public.goal_contributions (goal_id);
create index on public.price_logs (watch_id);
create index on public.checklist_items (trip_id);
create index on public.itinerary_items (trip_id);

-- updated_at automático + RLS (só os dois membros leem e escrevem)
do $$
declare t text;
begin
  foreach t in array array['profiles','destinations','trips','expenses','settlements','goals','goal_contributions','price_watches','price_logs','checklist_items','itinerary_items']
  loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    if t = 'profiles' then
      execute 'create policy membros_leem on public.profiles for select to authenticated using (public.is_member())';
      execute 'create policy membros_editam on public.profiles for update to authenticated using (public.is_member()) with check (public.is_member())';
    else
      execute format('create policy membros_tudo on public.%I for all to authenticated using (public.is_member()) with check (public.is_member())', t);
    end if;
  end loop;
end $$;

-- Fotos de comprovantes: bucket privado
insert into storage.buckets (id, name, public) values ('receipts', 'receipts', false) on conflict do nothing;
create policy "membros leem comprovantes" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and public.is_member());
create policy "membros enviam comprovantes" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and public.is_member());
create policy "membros editam comprovantes" on storage.objects for update to authenticated
  using (bucket_id = 'receipts' and public.is_member());
create policy "membros apagam comprovantes" on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and public.is_member());
