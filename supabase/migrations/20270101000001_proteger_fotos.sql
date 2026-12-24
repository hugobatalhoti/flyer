-- Foto escolhida pelo casal (enviada ou por link) nunca é trocada pela automática da Wikipédia nem apagada por um aparelho desatualizado.
-- Trocar, colar link, remover e "Buscar sozinho" continuam funcionando pelo app. Nenhum dado muda ao rodar.
create or replace function public.proteger_foto_do_destino() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.cover_url is not null and old.cover_source in ('upload', 'link')
     and (new.cover_source is null or new.cover_source = 'wikipedia') then
    new.cover_url := old.cover_url;
    new.cover_source := old.cover_source;
    new.cover_attribution := old.cover_attribution;
  end if;
  return new;
end $$;
drop trigger if exists proteger_foto on public.destinations;
create trigger proteger_foto before update on public.destinations for each row execute function public.proteger_foto_do_destino();
