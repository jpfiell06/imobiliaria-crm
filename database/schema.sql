-- =====================================================
-- imobiliaria-crm | Schema do banco (Supabase / Postgres)
-- Rodar uma vez no Supabase: SQL Editor > New query
-- =====================================================

-- ---------- TABELAS ----------

-- Imobiliárias (cadastradas apenas pela nossa equipe)
create table public.imobiliarias (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text not null unique,          -- usado no link público
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  constraint slug_formato check (slug ~ '^[a-z0-9-]+$')
);

-- Perfis dos corretores (ligam o login à imobiliária)
create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  imobiliaria_id uuid not null references public.imobiliarias (id) on delete cascade,
  nome text not null,
  criado_em timestamptz not null default now()
);

-- Imóveis
create table public.imoveis (
  id uuid primary key default gen_random_uuid(),
  imobiliaria_id uuid not null references public.imobiliarias (id) on delete cascade,
  titulo text not null,
  tipo_negocio text not null check (tipo_negocio in ('venda', 'aluguel')),
  preco numeric(12, 2) not null check (preco >= 0),
  bairro text,
  cidade text,
  descricao text,
  foto_url text,
  fotos_autorizadas boolean not null default false,  -- só aparece na vitrine se true
  status text not null default 'disponivel'
    check (status in ('disponivel', 'vendido', 'oculto')),
  criado_em timestamptz not null default now()
);

-- Contatos (leads)
create table public.contatos (
  id uuid primary key default gen_random_uuid(),
  imobiliaria_id uuid not null references public.imobiliarias (id) on delete cascade,
  imovel_id uuid not null references public.imoveis (id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 120),
  whatsapp text not null check (char_length(whatsapp) between 10 and 20),
  origem text not null default 'direto' check (char_length(origem) <= 50),
  consentimento boolean not null default false,
  etapa text not null default 'novo'
    check (etapa in ('novo', 'visita_marcada', 'negociacao', 'venda')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ---------- ÍNDICES ----------
create index idx_imoveis_imobiliaria on public.imoveis (imobiliaria_id);
create index idx_contatos_imobiliaria on public.contatos (imobiliaria_id);
create index idx_contatos_imovel on public.contatos (imovel_id);
create index idx_contatos_origem on public.contatos (imobiliaria_id, origem);

-- ---------- FUNÇÕES ----------

-- Descobre a imobiliária do usuário logado
create or replace function public.minha_imobiliaria_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select imobiliaria_id from public.perfis where id = auth.uid()
$$;

-- Atualiza a data de alteração do contato
create or replace function public.atualiza_data()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

create trigger trg_contatos_atualizado
before update on public.contatos
for each row execute function public.atualiza_data();

-- ---------- PERMISSÕES BÁSICAS ----------
revoke all on public.imobiliarias, public.perfis, public.imoveis, public.contatos
  from anon, authenticated;

grant select on public.imobiliarias to anon, authenticated;
grant select on public.perfis to authenticated;
grant select on public.imoveis to anon;
grant select, insert, update, delete on public.imoveis to authenticated;
grant insert on public.contatos to anon;
grant select, update on public.contatos to authenticated;
grant execute on function public.minha_imobiliaria_id() to authenticated;

-- ---------- PRIVACIDADE (RLS) ----------
alter table public.imobiliarias enable row level security;
alter table public.perfis enable row level security;
alter table public.imoveis enable row level security;
alter table public.contatos enable row level security;

-- Imobiliárias: o público vê as ativas (nome e link)
create policy "imobiliarias_publico_le_ativas"
on public.imobiliarias for select
to anon, authenticated
using (ativo = true);

-- Perfis: cada usuário vê só o seu
create policy "perfis_ve_o_proprio"
on public.perfis for select
to authenticated
using (id = auth.uid());

-- Imóveis: o público vê só os disponíveis, com fotos autorizadas
create policy "imoveis_publico_le_disponiveis"
on public.imoveis for select
to anon
using (
  status = 'disponivel'
  and fotos_autorizadas = true
  and imobiliaria_id in (select id from public.imobiliarias where ativo = true)
);

-- Imóveis: corretor gerencia só os da sua imobiliária
create policy "imoveis_corretor_le"
on public.imoveis for select
to authenticated
using (imobiliaria_id = public.minha_imobiliaria_id());

create policy "imoveis_corretor_cria"
on public.imoveis for insert
to authenticated
with check (imobiliaria_id = public.minha_imobiliaria_id());

create policy "imoveis_corretor_edita"
on public.imoveis for update
to authenticated
using (imobiliaria_id = public.minha_imobiliaria_id())
with check (imobiliaria_id = public.minha_imobiliaria_id());

create policy "imoveis_corretor_apaga"
on public.imoveis for delete
to authenticated
using (imobiliaria_id = public.minha_imobiliaria_id());

-- Contatos: o público só ENVIA (não consegue ler nada)
create policy "contatos_publico_envia"
on public.contatos for insert
to anon
with check (
  consentimento = true
  and etapa = 'novo'
  and exists (
    select 1 from public.imoveis i
    where i.id = contatos.imovel_id
      and i.imobiliaria_id = contatos.imobiliaria_id
      and i.status = 'disponivel'
  )
);

-- Contatos: corretor vê e atualiza só os da sua imobiliária
create policy "contatos_corretor_le"
on public.contatos for select
to authenticated
using (imobiliaria_id = public.minha_imobiliaria_id());

create policy "contatos_corretor_edita"
on public.contatos for update
to authenticated
using (imobiliaria_id = public.minha_imobiliaria_id())
with check (imobiliaria_id = public.minha_imobiliaria_id());
