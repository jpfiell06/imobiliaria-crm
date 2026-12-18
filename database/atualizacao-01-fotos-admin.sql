-- =====================================================
-- Atualização 01: administradores + carrossel de até 3 fotos
-- Rodar uma vez no Supabase: SQL Editor > New query
-- =====================================================

-- ---------- ADMINISTRADORES (nossa equipe) ----------
create table public.administradores (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  criado_em timestamptz not null default now()
);

create or replace function public.sou_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.administradores where id = auth.uid())
$$;

grant execute on function public.sou_admin() to authenticated;

-- ---------- FOTOS DO IMÓVEL (máximo 3) ----------
alter table public.imoveis drop column foto_url;

create table public.imovel_fotos (
  id uuid primary key default gen_random_uuid(),
  imovel_id uuid not null references public.imoveis (id) on delete cascade,
  url text not null,
  posicao int not null check (posicao between 1 and 3),
  criado_em timestamptz not null default now(),
  unique (imovel_id, posicao)
);

create index idx_fotos_imovel on public.imovel_fotos (imovel_id);

-- ---------- PERMISSÕES ----------
revoke all on public.administradores, public.imovel_fotos from anon, authenticated;

grant select on public.administradores to authenticated;
grant select on public.imovel_fotos to anon;
grant select, insert, update, delete on public.imovel_fotos to authenticated;

grant insert, update, delete on public.imobiliarias to authenticated;
grant insert, update, delete on public.perfis to authenticated;

-- ---------- PRIVACIDADE (RLS) ----------
alter table public.administradores enable row level security;
alter table public.imovel_fotos enable row level security;

create policy "admin_ve_o_proprio"
on public.administradores for select
to authenticated
using (id = auth.uid());

-- Fotos: o público vê só as de imóveis liberados
create policy "fotos_publico_le"
on public.imovel_fotos for select
to anon
using (
  exists (
    select 1 from public.imoveis i
    where i.id = imovel_fotos.imovel_id
      and i.status = 'disponivel'
      and i.fotos_autorizadas = true
  )
);

-- Fotos: o corretor só LÊ as da sua imobiliária
create policy "fotos_corretor_le"
on public.imovel_fotos for select
to authenticated
using (
  exists (
    select 1 from public.imoveis i
    where i.id = imovel_fotos.imovel_id
      and i.imobiliaria_id = public.minha_imobiliaria_id()
  )
);

-- Equipe (admin): controle total
create policy "fotos_admin_tudo"
on public.imovel_fotos for all
to authenticated
using (public.sou_admin())
with check (public.sou_admin());

create policy "imobiliarias_admin_tudo"
on public.imobiliarias for all
to authenticated
using (public.sou_admin())
with check (public.sou_admin());

create policy "perfis_admin_tudo"
on public.perfis for all
to authenticated
using (public.sou_admin())
with check (public.sou_admin());

create policy "imoveis_admin_tudo"
on public.imoveis for all
to authenticated
using (public.sou_admin())
with check (public.sou_admin());

-- ---------- CORRETOR NÃO LIBERA FOTOS ----------
-- Só a equipe pode mudar "fotos_autorizadas".
create or replace function public.protege_fotos_autorizadas()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.sou_admin() then
    if tg_op = 'INSERT' then
      new.fotos_autorizadas := false;
    else
      new.fotos_autorizadas := old.fotos_autorizadas;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_protege_fotos_autorizadas
before insert or update on public.imoveis
for each row execute function public.protege_fotos_autorizadas();

-- ---------- ARMAZENAMENTO DAS FOTOS ----------
insert into storage.buckets (id, name, public)
values ('fotos-imoveis', 'fotos-imoveis', true)
on conflict (id) do nothing;

create policy "storage_fotos_admin_envia"
on storage.objects for insert
to authenticated
with check (bucket_id = 'fotos-imoveis' and public.sou_admin());

create policy "storage_fotos_admin_edita"
on storage.objects for update
to authenticated
using (bucket_id = 'fotos-imoveis' and public.sou_admin());

create policy "storage_fotos_admin_apaga"
on storage.objects for delete
to authenticated
using (bucket_id = 'fotos-imoveis' and public.sou_admin());
