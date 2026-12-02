begin;

-- Vincula uma conta autenticada a uma escola ou à visão regional da 8ª GRE.
-- Os vínculos são provisionados pela administração do banco.
create table if not exists public.sap_acessos (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  papel text not null check (papel in ('gre', 'escola')),
  inep text,
  check (
    (papel = 'gre' and inep is null) or
    (papel = 'escola' and inep is not null and inep ~ '^[0-9]{8}$')
  )
);

-- Uma linha por aplicação, componente e escola. Dados apenas agregados.
create table if not exists public.sap_resultados_escola (
  avaliacao_id bigint not null check (avaliacao_id > 0),
  inep text not null check (inep ~ '^[0-9]{8}$'),
  ano smallint not null check (ano >= 2026),
  instrumento text not null check (instrumento in ('Minitestes', 'Simula+', 'Simulado Enem +')),
  aplicacao smallint not null check (aplicacao > 0),
  serie text not null check (length(btrim(serie)) > 0),
  disciplina text not null check (length(btrim(disciplina)) > 0),
  escola text not null check (length(btrim(escola)) > 0),
  aplicacao_em date not null,
  participantes integer not null check (participantes >= 0),
  consultado_em timestamptz not null,
  primary key (avaliacao_id, inep, disciplina)
);

create table if not exists public.sap_resultados_itens (
  avaliacao_id bigint not null,
  inep text not null,
  disciplina text not null,
  questao smallint not null check (questao > 0),
  habilidade text,
  gabarito text check (gabarito in ('A', 'B', 'C', 'D', 'E')),
  acertos integer not null check (acertos >= 0),
  erros integer not null check (erros >= 0),
  primary key (avaliacao_id, inep, disciplina, questao),
  foreign key (avaliacao_id, inep, disciplina)
    references public.sap_resultados_escola(avaliacao_id, inep, disciplina) on delete cascade
);

create index if not exists sap_resultados_escola_inep_idx
  on public.sap_resultados_escola(inep);
create index if not exists sap_resultados_itens_inep_idx
  on public.sap_resultados_itens(inep);

alter table public.sap_acessos enable row level security;
alter table public.sap_resultados_escola enable row level security;
alter table public.sap_resultados_itens enable row level security;

revoke all on public.sap_acessos, public.sap_resultados_escola, public.sap_resultados_itens
  from public, anon, authenticated;
grant select on public.sap_acessos, public.sap_resultados_escola, public.sap_resultados_itens
  to authenticated;
grant select, insert, update, delete
  on public.sap_acessos, public.sap_resultados_escola, public.sap_resultados_itens
  to service_role;

drop policy if exists sap_ler_proprio_acesso on public.sap_acessos;
create policy sap_ler_proprio_acesso on public.sap_acessos
  for select to authenticated using (usuario_id = (select auth.uid()));

drop policy if exists sap_ler_resultados_escola on public.sap_resultados_escola;
create policy sap_ler_resultados_escola on public.sap_resultados_escola
  for select to authenticated using (
    exists (
      select 1 from public.sap_acessos a
      where a.usuario_id = (select auth.uid())
        and (a.papel = 'gre' or a.inep = sap_resultados_escola.inep)
    )
  );

drop policy if exists sap_ler_resultados_itens on public.sap_resultados_itens;
create policy sap_ler_resultados_itens on public.sap_resultados_itens
  for select to authenticated using (
    exists (
      select 1 from public.sap_acessos a
      where a.usuario_id = (select auth.uid())
        and (a.papel = 'gre' or a.inep = sap_resultados_itens.inep)
    )
  );

commit;
