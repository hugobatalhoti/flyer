-- Push: um registro por aparelho de cada pessoa
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists dono_gerencia on public.push_subscriptions;
create policy dono_gerencia on public.push_subscriptions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Avisos de recordações novas para o parceiro
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('gasto','meta','viagem','lembrete','sistema','recordacao'));

-- Livros personalizáveis: foto de capa opcional e fonte do título
alter table public.memories add column if not exists cover_url text;
alter table public.memories add column if not exists cover_path text;
alter table public.memories add column if not exists cover_font text not null default 'padrao';
