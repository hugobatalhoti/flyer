-- Notificações entre os dois usuários, preferências no perfil e bucket de fotos de perfil.

-- Perfil: e-mail, foto, modo discreto e preferências de notificação
alter table public.profiles
  add column if not exists email text,
  add column if not exists avatar_url text,
  add column if not exists hide_values boolean not null default false,
  add column if not exists notify_expenses boolean not null default true,
  add column if not exists notify_goals boolean not null default true,
  add column if not exists notify_trips boolean not null default true;
update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare qtd int; pessoa text;
begin
  select count(*) into qtd from public.profiles;
  if qtd >= 2 then return new; end if;
  pessoa := case when qtd = 0 then 'hugo' else 'cecilia' end;
  insert into public.profiles (id, person, name, email)
  values (new.id, pessoa, case when pessoa = 'hugo' then 'Hugo' else 'Cecília' end, new.email);
  return new;
end $$;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  from_person text not null check (from_person in ('hugo','cecilia')),
  to_person text not null check (to_person in ('hugo','cecilia')),
  title text not null,
  message text not null default '',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notifications_to_idx on public.notifications (to_person, created_at desc);

drop trigger if exists set_updated_at on public.notifications;
create trigger set_updated_at before update on public.notifications for each row execute function public.set_updated_at();
alter table public.notifications enable row level security;
drop policy if exists membros_tudo on public.notifications;
create policy membros_tudo on public.notifications for all to authenticated using (public.is_member()) with check (public.is_member());

-- Tempo real (Supabase Realtime, disponível no plano gratuito)
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

-- Fotos de perfil: bucket público para leitura (as imagens têm 256 px), escrita só dos membros
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
drop policy if exists "membros enviam avatars" on storage.objects;
drop policy if exists "membros editam avatars" on storage.objects;
drop policy if exists "membros apagam avatars" on storage.objects;
create policy "membros enviam avatars" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and public.is_member());
create policy "membros editam avatars" on storage.objects for update to authenticated using (bucket_id = 'avatars' and public.is_member());
create policy "membros apagam avatars" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and public.is_member());
