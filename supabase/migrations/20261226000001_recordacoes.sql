-- Recordações: a estante de livros (uma história por lugar visitado) e as fotos de cada livro.
-- Preserva os dados existentes. Pode rodar mais de uma vez.

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete set null,
  destination_id uuid references public.destinations(id) on delete set null,
  title text not null,
  subtitle text not null default '',
  story text not null default '',
  color text not null default 'vinho' check (color in ('vinho','verde','azul','mostarda','ameixa','grafite')),
  happened_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.memory_photos (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.memories(id) on delete cascade,
  url text not null,
  storage_path text,
  caption text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists memory_photos_memory_id_idx on public.memory_photos (memory_id);

do $$
declare t text;
begin
  foreach t in array array['memories','memory_photos']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists membros_tudo on public.%I', t);
    execute format('create policy membros_tudo on public.%I for all to authenticated using (public.is_member()) with check (public.is_member())', t);
  end loop;
end $$;

-- Bucket "recordacoes" (leitura pública das fotos; envio, troca e remoção só dos dois usuários)
insert into storage.buckets (id, name, public) values ('recordacoes', 'recordacoes', true) on conflict (id) do nothing;
drop policy if exists "membros enviam recordacoes" on storage.objects;
drop policy if exists "membros editam recordacoes" on storage.objects;
drop policy if exists "membros apagam recordacoes" on storage.objects;
create policy "membros enviam recordacoes" on storage.objects for insert to authenticated with check (bucket_id = 'recordacoes' and public.is_member());
create policy "membros editam recordacoes" on storage.objects for update to authenticated using (bucket_id = 'recordacoes' and public.is_member());
create policy "membros apagam recordacoes" on storage.objects for delete to authenticated using (bucket_id = 'recordacoes' and public.is_member());
