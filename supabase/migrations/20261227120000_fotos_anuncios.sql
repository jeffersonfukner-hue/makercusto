-- Fotos dos anúncios (27/12/2026, desenho da prévia aprovado pelo dono; docs/PLANO_ESTUDIO.md).
-- Só cria coisa nova: a pasta privada 'anuncios' no Storage e as regras dela. A lista de fotos fica em anuncios.dados (ficha), sem tabela nova.
-- Caminho do arquivo: <dono_efetivo>/<id>.jpg. A equipe da oficina vê as mesmas fotos; ninguém de fora vê.
-- Para caber no plano gratuito: o app reduz a foto antes de enviar; aqui o teto é 600 KB por foto e 200 fotos por oficina.

create function public.cabe_foto_anuncio() returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare n integer;
begin
  if auth.uid() is null then return false; end if;
  select count(*) into n from storage.objects o
    where o.bucket_id = 'anuncios' and split_part(o.name, '/', 1) = public.dono_efetivo()::text;
  return n < 200;
end $$;
revoke all on function public.cabe_foto_anuncio() from public, anon;
grant execute on function public.cabe_foto_anuncio() to authenticated;

-- Os testes locais (PGlite) não têm o Storage: sem ele, só a função é criada.
do $$
begin
  if to_regclass('storage.objects') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('anuncios', 'anuncios', false, 614400, array['image/jpeg']) on conflict (id) do nothing;
  create policy "anuncios: ver as proprias" on storage.objects for select to authenticated
    using (bucket_id = 'anuncios' and split_part(name, '/', 1) = (select public.dono_efetivo())::text);
  create policy "anuncios: enviar as proprias" on storage.objects for insert to authenticated
    with check (bucket_id = 'anuncios' and split_part(name, '/', 1) = (select public.dono_efetivo())::text and public.cabe_foto_anuncio());
  create policy "anuncios: excluir as proprias" on storage.objects for delete to authenticated
    using (bucket_id = 'anuncios' and split_part(name, '/', 1) = (select public.dono_efetivo())::text);
end $$;
