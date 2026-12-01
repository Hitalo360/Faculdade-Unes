-- =============================================================================
-- UNES UNIVERSIDADE — SCHEMA POSTGRESQL / SUPABASE (REVISADO E ENDURECIDO)
-- Arquitetura normalizada, UUIDs, índices, integridade acadêmica, RLS sem
-- recursão, privilégios explícitos (GRANT/REVOKE) e idempotência para reexecução.
-- =============================================================================

create extension if not exists "pgcrypto";

grant usage on schema public to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 1. FUNÇÃO GENÉRICA DE ATUALIZAÇÃO DE TIMESTAMP
-- -----------------------------------------------------------------------------
create or replace function public.atualizar_timestamp()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. TABELA DE PERFIS DE USUÁRIO (VINCULADA A auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  nome_completo text not null check (char_length(trim(nome_completo)) >= 2),
  perfil text not null default 'aluno'
    check (perfil in ('administrador', 'secretaria', 'professor', 'aluno')),
  telefone text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_perfis_perfil on public.perfis(perfil);
create index if not exists idx_perfis_ativo on public.perfis(ativo);

drop trigger if exists trg_perfis_atualizado_em on public.perfis;
create trigger trg_perfis_atualizado_em
  before update on public.perfis
  for each row execute function public.atualizar_timestamp();

-- Impede que usuários não-administradores alterem seu próprio papel ou status
-- e impede alterações por usuários inativos
create or replace function public.proteger_alteracao_perfil()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  papel_chamador text;
  chamador_ativo boolean;
  jwt_role text;
  tem_vinculo_academico boolean;
begin
  jwt_role := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif((nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'), ''),
    ''
  );

  if auth.uid() is null and (
    jwt_role = 'service_role'
    or current_user in ('postgres', 'supabase_admin', 'supabase_auth_admin')
  ) then
    if tg_op = 'UPDATE' and new.perfil is distinct from old.perfil then
      if old.perfil = 'aluno' then
        select exists (select 1 from public.alunos a where a.perfil_id = new.id) into tem_vinculo_academico;
        if tem_vinculo_academico then
          raise exception 'Nao e possivel alterar o perfil de um usuario vinculado ao cadastro de alunos.';
        end if;
      elsif old.perfil = 'professor' then
        select exists (select 1 from public.professores pr where pr.perfil_id = new.id) into tem_vinculo_academico;
        if tem_vinculo_academico then
          raise exception 'Nao e possivel alterar o perfil de um usuario vinculado ao cadastro de professores.';
        end if;
      end if;
    end if;
    return new;
  end if;

  if auth.uid() is null then
    raise exception 'Autenticacao obrigatoria para alterar perfis.';
  end if;

  select p.perfil, p.ativo
  into papel_chamador, chamador_ativo
  from public.perfis p
  where p.id = auth.uid();

  if coalesce(chamador_ativo, false) = false then
    raise exception 'Usuario inativo nao pode realizar alteracoes cadastrais.';
  end if;

  if coalesce(papel_chamador, '') <> 'administrador' then
    if new.perfil is distinct from old.perfil or new.ativo is distinct from old.ativo then
      raise exception 'Permissao negada para alterar nivel de acesso ou status do perfil.';
    end if;
    if new.email is distinct from old.email then
      raise exception 'Permissao negada para alterar o e-mail institucional diretamente.';
    end if;
  else
    if new.perfil is distinct from old.perfil then
      if old.perfil = 'aluno' then
        select exists (select 1 from public.alunos a where a.perfil_id = new.id) into tem_vinculo_academico;
        if tem_vinculo_academico then
          raise exception 'Nao e possivel alterar o perfil de um usuario que possui registro na tabela de alunos.';
        end if;
      elsif old.perfil = 'professor' then
        select exists (select 1 from public.professores pr where pr.perfil_id = new.id) into tem_vinculo_academico;
        if tem_vinculo_academico then
          raise exception 'Nao e possivel alterar o perfil de um usuario que possui registro na tabela de professores.';
        end if;
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_perfis_proteger_papel on public.perfis;
create trigger trg_perfis_proteger_papel
  before update on public.perfis
  for each row execute function public.proteger_alteracao_perfil();

-- Cria perfil automaticamente ao cadastrar usuario no Supabase Auth
create or replace function public.ao_criar_usuario_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfis (id, email, nome_completo, perfil, ativo)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome_completo'), ''), split_part(new.email, '@', 1)),
    'aluno',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.ao_criar_usuario_auth();

-- -----------------------------------------------------------------------------
-- 3. CATÁLOGO ACADÊMICO: CATEGORIAS, CURSOS, DISCIPLINAS, GRADES
-- -----------------------------------------------------------------------------
create table if not exists public.categorias_cursos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  nome text not null,
  descricao text,
  ordem integer not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists trg_categorias_cursos_atualizado_em on public.categorias_cursos;
create trigger trg_categorias_cursos_atualizado_em
  before update on public.categorias_cursos
  for each row execute function public.atualizar_timestamp();

create table if not exists public.cursos (
  id uuid primary key default gen_random_uuid(),
  categoria_id uuid not null references public.categorias_cursos(id) on delete restrict,
  slug text not null unique,
  nome text not null,
  tipo_formacao text not null,
  duracao text not null,
  descricao text not null,
  apresentacao text not null,
  objetivos text[] not null default '{}',
  modalidade_proposta text not null default 'Presencial em Betim (MG) com atividades práticas em laboratório',
  turno_padrao text not null default 'Noturno / Matutino',
  perfil_profissional text not null,
  areas_atuacao text[] not null default '{}',
  competencias text[] not null default '{}',
  mercado_trabalho text not null,
  faqs jsonb not null default '[]'::jsonb,
  icone text not null default 'cpu',
  imagem_url text,
  ativo boolean not null default true,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_cursos_categoria on public.cursos(categoria_id);
create index if not exists idx_cursos_ativo on public.cursos(ativo);

drop trigger if exists trg_cursos_atualizado_em on public.cursos;
create trigger trg_cursos_atualizado_em
  before update on public.cursos
  for each row execute function public.atualizar_timestamp();

create table if not exists public.disciplinas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nome text not null,
  carga_horaria integer not null check (carga_horaria > 0),
  ementa text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists trg_disciplinas_atualizado_em on public.disciplinas;
create trigger trg_disciplinas_atualizado_em
  before update on public.disciplinas
  for each row execute function public.atualizar_timestamp();

create table if not exists public.grades_curriculares (
  id uuid primary key default gen_random_uuid(),
  curso_id uuid not null references public.cursos(id) on delete cascade,
  disciplina_id uuid not null references public.disciplinas(id) on delete cascade,
  semestre integer not null check (semestre between 1 and 12),
  obrigatoria boolean not null default true,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (curso_id, disciplina_id)
);

create index if not exists idx_grades_curso on public.grades_curriculares(curso_id);

drop trigger if exists trg_grades_atualizado_em on public.grades_curriculares;
create trigger trg_grades_atualizado_em
  before update on public.grades_curriculares
  for each row execute function public.atualizar_timestamp();

-- -----------------------------------------------------------------------------
-- 4. COMUNICAÇÃO INSTITUCIONAL: NOTÍCIAS E EVENTOS
-- -----------------------------------------------------------------------------
create table if not exists public.noticias (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  categoria text not null,
  titulo text not null,
  resumo text not null,
  conteudo text not null,
  imagem_url text,
  publicado_em timestamptz not null default now(),
  publicado boolean not null default true,
  criado_por uuid references public.perfis(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_noticias_publicado on public.noticias(publicado, publicado_em desc);

drop trigger if exists trg_noticias_atualizado_em on public.noticias;
create trigger trg_noticias_atualizado_em
  before update on public.noticias
  for each row execute function public.atualizar_timestamp();

create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  titulo text not null,
  categoria text not null,
  descricao text not null,
  local text not null default 'Campus Betim — Minas Gerais',
  data_inicio timestamptz not null,
  data_fim timestamptz,
  imagem_url text,
  publicado boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_eventos_data on public.eventos(publicado, data_inicio asc);

drop trigger if exists trg_eventos_atualizado_em on public.eventos;
create trigger trg_eventos_atualizado_em
  before update on public.eventos
  for each row execute function public.atualizar_timestamp();

-- -----------------------------------------------------------------------------
-- 5. ATENDIMENTO E CAPTAÇÃO: CONTATOS E INSCRIÇÕES
-- -----------------------------------------------------------------------------
create table if not exists public.contatos (
  id uuid primary key default gen_random_uuid(),
  nome_completo text not null check (char_length(trim(nome_completo)) between 2 and 150),
  email text not null check (char_length(trim(email)) between 5 and 254 and position('@' in email) > 1),
  mensagem text not null check (char_length(trim(mensagem)) between 5 and 3000),
  status text not null default 'novo'
    check (status in ('novo', 'em_atendimento', 'respondido', 'arquivado')),
  observacao_interna text,
  respondido_por uuid references public.perfis(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_contatos_status on public.contatos(status, criado_em desc);
create index if not exists idx_contatos_email_criado on public.contatos(email, criado_em desc);

drop trigger if exists trg_contatos_atualizado_em on public.contatos;
create trigger trg_contatos_atualizado_em
  before update on public.contatos
  for each row execute function public.atualizar_timestamp();

create table if not exists public.inscricoes (
  id uuid primary key default gen_random_uuid(),
  nome_completo text not null check (char_length(trim(nome_completo)) between 2 and 150),
  email text not null check (char_length(trim(email)) between 5 and 254 and position('@' in email) > 1),
  telefone text not null check (char_length(trim(telefone)) between 8 and 30),
  curso_id uuid not null references public.cursos(id) on delete restrict,
  modalidade text not null check (char_length(trim(modalidade)) between 2 and 60),
  turno_preferencia text not null check (turno_preferencia in ('Manhã', 'Tarde', 'Noite')),
  status text not null default 'pendente'
    check (status in ('pendente', 'em_analise', 'contato_realizado', 'aprovada', 'cancelada')),
  observacoes text,
  analisado_por uuid references public.perfis(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_inscricoes_status on public.inscricoes(status, criado_em desc);
create index if not exists idx_inscricoes_curso on public.inscricoes(curso_id);
create index if not exists idx_inscricoes_email_criado on public.inscricoes(email, criado_em desc);

drop trigger if exists trg_inscricoes_atualizado_em on public.inscricoes;
create trigger trg_inscricoes_atualizado_em
  before update on public.inscricoes
  for each row execute function public.atualizar_timestamp();

-- -----------------------------------------------------------------------------
-- 6. GESTÃO ACADÊMICA: ALUNOS, PROFESSORES, TURMAS, MATRÍCULAS, NOTAS, FREQUÊNCIAS
-- -----------------------------------------------------------------------------
create table if not exists public.alunos (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null unique references public.perfis(id) on delete cascade,
  ra text not null unique,
  curso_id uuid not null references public.cursos(id) on delete restrict,
  status_academico text not null default 'ativo'
    check (status_academico in ('ativo', 'trancado', 'formado', 'inativo')),
  data_ingresso date not null default current_date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_alunos_curso on public.alunos(curso_id);

drop trigger if exists trg_alunos_atualizado_em on public.alunos;
create trigger trg_alunos_atualizado_em
  before update on public.alunos
  for each row execute function public.atualizar_timestamp();

create table if not exists public.professores (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null unique references public.perfis(id) on delete cascade,
  registro_docente text not null unique,
  titulacao text not null default 'Mestre',
  area_atuacao text not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

drop trigger if exists trg_professores_atualizado_em on public.professores;
create trigger trg_professores_atualizado_em
  before update on public.professores
  for each row execute function public.atualizar_timestamp();

create table if not exists public.turmas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nome text not null,
  curso_id uuid not null references public.cursos(id) on delete restrict,
  semestre_letivo text not null,
  turno text not null check (turno in ('Manhã', 'Tarde', 'Noite')),
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_turmas_curso on public.turmas(curso_id);

drop trigger if exists trg_turmas_atualizado_em on public.turmas;
create trigger trg_turmas_atualizado_em
  before update on public.turmas
  for each row execute function public.atualizar_timestamp();

create table if not exists public.turmas_disciplinas (
  id uuid primary key default gen_random_uuid(),
  turma_id uuid not null references public.turmas(id) on delete cascade,
  disciplina_id uuid not null references public.disciplinas(id) on delete restrict,
  professor_id uuid references public.professores(id) on delete set null,
  sala text,
  horario text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (turma_id, disciplina_id)
);

create index if not exists idx_turmas_disciplinas_prof on public.turmas_disciplinas(professor_id);
create index if not exists idx_turmas_disciplinas_turma on public.turmas_disciplinas(turma_id);

drop trigger if exists trg_turmas_disciplinas_atualizado_em on public.turmas_disciplinas;
create trigger trg_turmas_disciplinas_atualizado_em
  before update on public.turmas_disciplinas
  for each row execute function public.atualizar_timestamp();

create table if not exists public.matriculas (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  turma_id uuid not null references public.turmas(id) on delete restrict,
  status text not null default 'ativa'
    check (status in ('ativa', 'trancada', 'concluida', 'cancelada')),
  data_matricula date not null default current_date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (aluno_id, turma_id)
);

create index if not exists idx_matriculas_aluno on public.matriculas(aluno_id);
create index if not exists idx_matriculas_turma on public.matriculas(turma_id);
create index if not exists idx_matriculas_status on public.matriculas(turma_id, aluno_id, status);

drop trigger if exists trg_matriculas_atualizado_em on public.matriculas;
create trigger trg_matriculas_atualizado_em
  before update on public.matriculas
  for each row execute function public.atualizar_timestamp();

create table if not exists public.avaliacoes (
  id uuid primary key default gen_random_uuid(),
  turma_disciplina_id uuid not null references public.turmas_disciplinas(id) on delete cascade,
  titulo text not null,
  peso numeric(5,2) not null default 1.00 check (peso > 0),
  nota_maxima numeric(5,2) not null default 10.00 check (nota_maxima > 0),
  data_avaliacao date not null default current_date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_avaliacoes_td on public.avaliacoes(turma_disciplina_id);

drop trigger if exists trg_avaliacoes_atualizado_em on public.avaliacoes;
create trigger trg_avaliacoes_atualizado_em
  before update on public.avaliacoes
  for each row execute function public.atualizar_timestamp();

create table if not exists public.notas (
  id uuid primary key default gen_random_uuid(),
  avaliacao_id uuid not null references public.avaliacoes(id) on delete cascade,
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  valor numeric(5,2) not null check (valor >= 0),
  observacao text,
  lancado_por uuid references public.professores(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (avaliacao_id, aluno_id)
);

create index if not exists idx_notas_aluno on public.notas(aluno_id);
create index if not exists idx_notas_avaliacao on public.notas(avaliacao_id);

drop trigger if exists trg_notas_atualizado_em on public.notas;
create trigger trg_notas_atualizado_em
  before update on public.notas
  for each row execute function public.atualizar_timestamp();

create table if not exists public.frequencias (
  id uuid primary key default gen_random_uuid(),
  turma_disciplina_id uuid not null references public.turmas_disciplinas(id) on delete cascade,
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  data_aula date not null,
  presente boolean not null default true,
  justificativa text,
  registrado_por uuid references public.professores(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (turma_disciplina_id, aluno_id, data_aula)
);

create index if not exists idx_frequencias_aluno on public.frequencias(aluno_id);
create index if not exists idx_frequencias_td on public.frequencias(turma_disciplina_id, data_aula);

drop trigger if exists trg_frequencias_atualizado_em on public.frequencias;
create trigger trg_frequencias_atualizado_em
  before update on public.frequencias
  for each row execute function public.atualizar_timestamp();

-- -----------------------------------------------------------------------------
-- 7. FUNÇÕES AUXILIARES DE AUTORIZAÇÃO (SECURITY DEFINER SEM RECURSÃO)
-- -----------------------------------------------------------------------------
create or replace function public.obter_perfil_usuario()
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select p.perfil
  from public.perfis p
  where p.id = auth.uid()
    and p.ativo = true
  limit 1;
$$;

create or replace function public.usuario_ativo()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.perfis p
    where p.id = auth.uid()
      and p.ativo = true
  );
$$;

create or replace function public.eh_administrador()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(public.obter_perfil_usuario() = 'administrador', false);
$$;

create or replace function public.eh_staff()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(public.obter_perfil_usuario() in ('administrador', 'secretaria'), false);
$$;

create or replace function public.eh_professor_ativo()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(public.obter_perfil_usuario() = 'professor', false);
$$;

create or replace function public.eh_aluno_ativo()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(public.obter_perfil_usuario() = 'aluno', false);
$$;

-- Verifica se aluno pertence ao usuário ativo autenticado
create or replace function public.aluno_pertence_usuario(p_aluno_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.alunos a
    join public.perfis p on p.id = a.perfil_id
    where a.id = p_aluno_id
      and a.perfil_id = auth.uid()
      and p.ativo = true
      and p.perfil = 'aluno'
  );
$$;

-- Verifica se aluno ativo possui matrícula (não cancelada) na turma
create or replace function public.aluno_matriculado_em_turma(p_turma_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.matriculas m
    join public.alunos a on a.id = m.aluno_id
    join public.perfis p on p.id = a.perfil_id
    where m.turma_id = p_turma_id
      and m.status <> 'cancelada'
      and a.perfil_id = auth.uid()
      and p.ativo = true
      and p.perfil = 'aluno'
  );
$$;

-- Verifica se aluno ativo está matriculado na turma da oferta turma_disciplina
create or replace function public.aluno_matriculado_em_td(p_td_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.turmas_disciplinas td
    join public.matriculas m on m.turma_id = td.turma_id
    join public.alunos a on a.id = m.aluno_id
    join public.perfis p on p.id = a.perfil_id
    where td.id = p_td_id
      and m.status <> 'cancelada'
      and a.perfil_id = auth.uid()
      and p.ativo = true
      and p.perfil = 'aluno'
  );
$$;

-- Verifica se um aluno específico está matriculado (não cancelado) na oferta turma_disciplina
create or replace function public.aluno_matriculado_em_td_por_id(p_aluno_id uuid, p_td_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.turmas_disciplinas td
    join public.matriculas m on m.turma_id = td.turma_id
    where td.id = p_td_id
      and m.aluno_id = p_aluno_id
      and m.status <> 'cancelada'
  );
$$;

-- Verifica se um aluno específico está ATIVO e com matrícula ATIVA na oferta turma_disciplina
create or replace function public.aluno_matriculado_ativo_em_td(p_aluno_id uuid, p_td_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.turmas_disciplinas td
    join public.matriculas m on m.turma_id = td.turma_id
    join public.alunos a on a.id = m.aluno_id
    join public.perfis p on p.id = a.perfil_id
    where td.id = p_td_id
      and m.aluno_id = p_aluno_id
      and m.status = 'ativa'
      and a.status_academico = 'ativo'
      and p.ativo = true
  );
$$;

-- Verifica se um aluno específico está matriculado na turma da avaliação
create or replace function public.aluno_matriculado_em_avaliacao(p_aluno_id uuid, p_avaliacao_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.avaliacoes av
    join public.turmas_disciplinas td on td.id = av.turma_disciplina_id
    join public.matriculas m on m.turma_id = td.turma_id
    where av.id = p_avaliacao_id
      and m.aluno_id = p_aluno_id
      and m.status <> 'cancelada'
  );
$$;

-- Verifica se um aluno específico está ATIVO e com matrícula ATIVA na avaliação
create or replace function public.aluno_matriculado_ativo_em_avaliacao(p_aluno_id uuid, p_avaliacao_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.avaliacoes av
    where av.id = p_avaliacao_id
      and public.aluno_matriculado_ativo_em_td(p_aluno_id, av.turma_disciplina_id)
  );
$$;

-- Verifica se professor ativo leciona alguma disciplina da turma
create or replace function public.professor_leciona_turma(p_turma_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.turmas_disciplinas td
    join public.professores prof on prof.id = td.professor_id
    join public.perfis p on p.id = prof.perfil_id
    where td.turma_id = p_turma_id
      and prof.perfil_id = auth.uid()
      and p.ativo = true
      and p.perfil = 'professor'
  );
$$;

-- Verifica se professor ativo é responsável pela oferta turma_disciplina
create or replace function public.professor_leciona_td(p_td_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.turmas_disciplinas td
    join public.professores prof on prof.id = td.professor_id
    join public.perfis p on p.id = prof.perfil_id
    where td.id = p_td_id
      and prof.perfil_id = auth.uid()
      and p.ativo = true
      and p.perfil = 'professor'
  );
$$;

-- Verifica se professor ativo é responsável pela avaliação
create or replace function public.professor_leciona_avaliacao(p_avaliacao_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.avaliacoes av
    join public.turmas_disciplinas td on td.id = av.turma_disciplina_id
    join public.professores prof on prof.id = td.professor_id
    join public.perfis p on p.id = prof.perfil_id
    where av.id = p_avaliacao_id
      and prof.perfil_id = auth.uid()
      and p.ativo = true
      and p.perfil = 'professor'
  );
$$;

-- Verifica se professor ativo leciona para o aluno em alguma turma
create or replace function public.professor_leciona_aluno(p_aluno_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.matriculas m
    join public.turmas_disciplinas td on td.turma_id = m.turma_id
    join public.professores prof on prof.id = td.professor_id
    join public.perfis p on p.id = prof.perfil_id
    where m.aluno_id = p_aluno_id
      and m.status <> 'cancelada'
      and prof.perfil_id = auth.uid()
      and p.ativo = true
      and p.perfil = 'professor'
  );
$$;

-- Permite que professor ativo visualize o nome/e-mail de alunos de suas turmas
create or replace function public.professor_pode_ver_perfil(p_perfil_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.alunos a
    join public.matriculas m on m.aluno_id = a.id
    join public.turmas_disciplinas td on td.turma_id = m.turma_id
    join public.professores prof on prof.id = td.professor_id
    join public.perfis p on p.id = prof.perfil_id
    where a.perfil_id = p_perfil_id
      and m.status <> 'cancelada'
      and prof.perfil_id = auth.uid()
      and p.ativo = true
      and p.perfil = 'professor'
  );
$$;

-- Permite que aluno ativo visualize o nome do docente de suas disciplinas
create or replace function public.aluno_pode_ver_perfil(p_perfil_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.professores prof
    join public.turmas_disciplinas td on td.professor_id = prof.id
    join public.matriculas m on m.turma_id = td.turma_id
    join public.alunos a on a.id = m.aluno_id
    join public.perfis p on p.id = a.perfil_id
    where prof.perfil_id = p_perfil_id
      and m.status <> 'cancelada'
      and a.perfil_id = auth.uid()
      and p.ativo = true
      and p.perfil = 'aluno'
  );
$$;

-- Permite que aluno ativo visualize o registro docente apenas dos professores de suas turmas
create or replace function public.aluno_pode_ver_professor(p_professor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.turmas_disciplinas td
    join public.matriculas m on m.turma_id = td.turma_id
    join public.alunos a on a.id = m.aluno_id
    join public.perfis p on p.id = a.perfil_id
    where td.professor_id = p_professor_id
      and m.status <> 'cancelada'
      and a.perfil_id = auth.uid()
      and p.ativo = true
      and p.perfil = 'aluno'
  );
$$;

-- Restringe execução das funções auxiliares
revoke all on function public.atualizar_timestamp() from public;
revoke all on function public.proteger_alteracao_perfil() from public;
revoke all on function public.ao_criar_usuario_auth() from public;

revoke all on function public.obter_perfil_usuario() from public;
grant execute on function public.obter_perfil_usuario() to anon, authenticated;

revoke all on function public.usuario_ativo() from public;
grant execute on function public.usuario_ativo() to anon, authenticated;

revoke all on function public.eh_administrador() from public;
grant execute on function public.eh_administrador() to anon, authenticated;

revoke all on function public.eh_staff() from public;
grant execute on function public.eh_staff() to anon, authenticated;

revoke all on function public.eh_professor_ativo() from public;
grant execute on function public.eh_professor_ativo() to authenticated;

revoke all on function public.eh_aluno_ativo() from public;
grant execute on function public.eh_aluno_ativo() to authenticated;

revoke all on function public.aluno_pertence_usuario(uuid) from public;
grant execute on function public.aluno_pertence_usuario(uuid) to authenticated;

revoke all on function public.aluno_matriculado_em_turma(uuid) from public;
grant execute on function public.aluno_matriculado_em_turma(uuid) to authenticated;

revoke all on function public.aluno_matriculado_em_td(uuid) from public;
grant execute on function public.aluno_matriculado_em_td(uuid) to authenticated;

revoke all on function public.aluno_matriculado_em_td_por_id(uuid, uuid) from public;
grant execute on function public.aluno_matriculado_em_td_por_id(uuid, uuid) to authenticated;

revoke all on function public.aluno_matriculado_ativo_em_td(uuid, uuid) from public;
grant execute on function public.aluno_matriculado_ativo_em_td(uuid, uuid) to authenticated;

revoke all on function public.aluno_matriculado_em_avaliacao(uuid, uuid) from public;
grant execute on function public.aluno_matriculado_em_avaliacao(uuid, uuid) to authenticated;

revoke all on function public.aluno_matriculado_ativo_em_avaliacao(uuid, uuid) from public;
grant execute on function public.aluno_matriculado_ativo_em_avaliacao(uuid, uuid) to authenticated;

revoke all on function public.professor_leciona_turma(uuid) from public;
grant execute on function public.professor_leciona_turma(uuid) to authenticated;

revoke all on function public.professor_leciona_td(uuid) from public;
grant execute on function public.professor_leciona_td(uuid) to authenticated;

revoke all on function public.professor_leciona_avaliacao(uuid) from public;
grant execute on function public.professor_leciona_avaliacao(uuid) to authenticated;

revoke all on function public.professor_leciona_aluno(uuid) from public;
grant execute on function public.professor_leciona_aluno(uuid) to authenticated;

revoke all on function public.professor_pode_ver_perfil(uuid) from public;
grant execute on function public.professor_pode_ver_perfil(uuid) to authenticated;

revoke all on function public.aluno_pode_ver_perfil(uuid) from public;
grant execute on function public.aluno_pode_ver_perfil(uuid) to authenticated;

revoke all on function public.aluno_pode_ver_professor(uuid) from public;
grant execute on function public.aluno_pode_ver_professor(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 8. TRIGGERS DE CONSISTÊNCIA ACADÊMICA E PROTEÇÃO CONTRA ABUSOS
-- -----------------------------------------------------------------------------

-- 8.1 Proteção de formulários públicos: CONTATOS
create or replace function public.proteger_insercao_contato()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  envios_recentes_email integer;
  envios_recentes_globais integer;
begin
  new.nome_completo := trim(new.nome_completo);
  new.email := lower(trim(new.email));
  new.mensagem := trim(new.mensagem);

  if new.email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Informe um endereco de e-mail valido.';
  end if;

  if not public.eh_staff() then
    -- Rejeita tentativas de manipulação de campos internos via payload público
    if new.observacao_interna is not null
       or new.respondido_por is not null
       or (new.status is not null and new.status <> 'novo') then
      raise exception 'Campos internos nao podem ser definidos no envio publico.';
    end if;

    new.status := 'novo';
    new.observacao_interna := null;
    new.respondido_por := null;
    new.criado_em := now();
    new.atualizado_em := now();

    -- Limite de envios por e-mail (60 segundos) e proteção global contra flood
    select count(*) into envios_recentes_email
    from public.contatos c
    where c.email = new.email
      and c.criado_em > now() - interval '60 seconds';

    if envios_recentes_email >= 1 then
      raise exception 'Aguarde alguns instantes antes de enviar outra mensagem.';
    end if;

    select count(*) into envios_recentes_globais
    from public.contatos c
    where c.criado_em > now() - interval '1 minute';

    if envios_recentes_globais >= 15 then
      raise exception 'Volume elevado de solicitacoes no momento. Tente novamente em instantes.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_contatos_proteger_publico on public.contatos;
create trigger trg_contatos_proteger_publico
  before insert on public.contatos
  for each row execute function public.proteger_insercao_contato();

-- 8.2 Proteção de formulários públicos: INSCRIÇÕES
create or replace function public.proteger_insercao_inscricao()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  curso_ativo boolean;
  duplicadas_recentes integer;
  envios_email_recentes integer;
  envios_globais_recentes integer;
begin
  new.nome_completo := trim(new.nome_completo);
  new.email := lower(trim(new.email));
  new.telefone := trim(new.telefone);
  new.modalidade := trim(new.modalidade);

  if new.email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Informe um endereco de e-mail valido.';
  end if;

  if char_length(regexp_replace(new.telefone, '\D', '', 'g')) < 8 then
    raise exception 'Informe um numero de telefone valido com DDD.';
  end if;

  select c.ativo into curso_ativo
  from public.cursos c
  where c.id = new.curso_id;

  if coalesce(curso_ativo, false) = false then
    raise exception 'O curso selecionado nao esta ativo para novas inscricoes.';
  end if;

  if not public.eh_staff() then
    -- Rejeita tentativas de manipulação de campos internos via payload público
    if new.observacoes is not null
       or new.analisado_por is not null
       or (new.status is not null and new.status <> 'pendente') then
      raise exception 'Campos internos nao podem ser definidos na inscricao publica.';
    end if;

    new.status := 'pendente';
    new.observacoes := null;
    new.analisado_por := null;
    new.criado_em := now();
    new.atualizado_em := now();

    select count(*) into duplicadas_recentes
    from public.inscricoes i
    where i.email = new.email
      and i.curso_id = new.curso_id
      and i.criado_em > now() - interval '5 minutes';

    if duplicadas_recentes >= 1 then
      raise exception 'Ja existe uma solicitacao recente para este curso com o e-mail informado.';
    end if;

    select count(*) into envios_email_recentes
    from public.inscricoes i
    where i.email = new.email
      and i.criado_em > now() - interval '5 minutes';

    if envios_email_recentes >= 3 then
      raise exception 'Limite temporario de inscricoes atingido para este e-mail.';
    end if;

    select count(*) into envios_globais_recentes
    from public.inscricoes i
    where i.criado_em > now() - interval '1 minute';

    if envios_globais_recentes >= 20 then
      raise exception 'Volume elevado de inscricoes no momento. Tente novamente em instantes.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_inscricoes_proteger_publico on public.inscricoes;
create trigger trg_inscricoes_proteger_publico
  before insert on public.inscricoes
  for each row execute function public.proteger_insercao_inscricao();

-- 8.3 Consistência de ALUNOS
create or replace function public.validar_aluno_consistencia()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_perfil text;
  v_ativo boolean;
  v_curso_ativo boolean;
  v_matriculas_outro_curso integer;
begin
  select p.perfil, p.ativo into v_perfil, v_ativo
  from public.perfis p
  where p.id = new.perfil_id;

  if v_perfil is null then
    raise exception 'Perfil do aluno nao encontrado.';
  end if;

  if v_perfil <> 'aluno' then
    raise exception 'O usuario vinculado ao registro de aluno deve possuir perfil aluno.';
  end if;

  if not v_ativo and new.status_academico = 'ativo' then
    raise exception 'Nao e possivel manter aluno ativo para um usuario inativo.';
  end if;

  select c.ativo into v_curso_ativo from public.cursos c where c.id = new.curso_id;
  if tg_op = 'INSERT' and coalesce(v_curso_ativo, false) = false then
    raise exception 'Nao e possivel vincular novo aluno a um curso inativo.';
  end if;

  if tg_op = 'UPDATE' and new.curso_id is distinct from old.curso_id then
    select count(*) into v_matriculas_outro_curso
    from public.matriculas m
    join public.turmas t on t.id = m.turma_id
    where m.aluno_id = new.id
      and m.status in ('ativa', 'trancada')
      and t.curso_id <> new.curso_id;

    if v_matriculas_outro_curso > 0 then
      raise exception 'Nao e possivel alterar o curso do aluno enquanto houver matriculas em turmas de outro curso.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_alunos_validar_consistencia on public.alunos;
create trigger trg_alunos_validar_consistencia
  before insert or update on public.alunos
  for each row execute function public.validar_aluno_consistencia();

-- 8.4 Consistência de PROFESSORES
create or replace function public.validar_professor_consistencia()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_perfil text;
  v_ativo boolean;
begin
  select p.perfil, p.ativo into v_perfil, v_ativo
  from public.perfis p
  where p.id = new.perfil_id;

  if v_perfil is null then
    raise exception 'Perfil do docente nao encontrado.';
  end if;

  if v_perfil <> 'professor' then
    raise exception 'O usuario vinculado ao cadastro docente deve possuir perfil professor.';
  end if;

  if tg_op = 'INSERT' and not v_ativo then
    raise exception 'Nao e possivel cadastrar docente para usuario inativo.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_professores_validar_consistencia on public.professores;
create trigger trg_professores_validar_consistencia
  before insert or update on public.professores
  for each row execute function public.validar_professor_consistencia();

-- 8.5 Consistência de TURMAS
create or replace function public.validar_turma_consistencia()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_curso_ativo boolean;
  v_tem_vinculos boolean;
begin
  select c.ativo into v_curso_ativo from public.cursos c where c.id = new.curso_id;
  if tg_op = 'INSERT' and coalesce(v_curso_ativo, false) = false then
    raise exception 'Nao e possivel criar turma para um curso inativo.';
  end if;

  if tg_op = 'UPDATE' and new.curso_id is distinct from old.curso_id then
    select (
      exists (select 1 from public.matriculas m where m.turma_id = new.id)
      or exists (select 1 from public.turmas_disciplinas td where td.turma_id = new.id)
    ) into v_tem_vinculos;

    if v_tem_vinculos then
      raise exception 'Nao e possivel alterar o curso de uma turma com disciplinas ou matriculas vinculadas.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_turmas_validar_consistencia on public.turmas;
create trigger trg_turmas_validar_consistencia
  before insert or update on public.turmas
  for each row execute function public.validar_turma_consistencia();

-- 8.6 Proteção e consistência de GRADES CURRICULARES
create or replace function public.validar_grade_consistencia()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_disc_ativa boolean;
begin
  select d.ativo into v_disc_ativa
  from public.disciplinas d
  where d.id = new.disciplina_id;

  if tg_op = 'INSERT' and coalesce(v_disc_ativa, false) = false then
    raise exception 'Nao e possivel vincular uma disciplina inativa a grade curricular.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_grades_validar_consistencia on public.grades_curriculares;
create trigger trg_grades_validar_consistencia
  before insert or update on public.grades_curriculares
  for each row execute function public.validar_grade_consistencia();

create or replace function public.validar_grade_em_uso()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_em_uso boolean;
begin
  if tg_op = 'DELETE' or (tg_op = 'UPDATE' and (new.curso_id is distinct from old.curso_id or new.disciplina_id is distinct from old.disciplina_id)) then
    select exists (
      select 1
      from public.turmas_disciplinas td
      join public.turmas t on t.id = td.turma_id
      where t.curso_id = old.curso_id
        and td.disciplina_id = old.disciplina_id
    ) into v_em_uso;

    if v_em_uso then
      raise exception 'Nao e possivel remover ou desvincular disciplina da grade enquanto houver turma utilizando esta oferta.';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_grades_validar_em_uso on public.grades_curriculares;
create trigger trg_grades_validar_em_uso
  before update or delete on public.grades_curriculares
  for each row execute function public.validar_grade_em_uso();

-- 8.7 Consistência de TURMAS_DISCIPLINAS (Turma + Curso + Disciplina da Grade + Professor ativo)
create or replace function public.validar_turma_disciplina_consistencia()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_turma_curso_id uuid;
  v_turma_ativa boolean;
  v_disc_ativa boolean;
  v_na_grade boolean;
  v_prof_ativo boolean;
  v_tem_registros boolean;
begin
  select t.curso_id, t.ativa into v_turma_curso_id, v_turma_ativa
  from public.turmas t
  where t.id = new.turma_id;

  select d.ativo into v_disc_ativa
  from public.disciplinas d
  where d.id = new.disciplina_id;

  if tg_op = 'INSERT' then
    if coalesce(v_turma_ativa, false) = false then
      raise exception 'Nao e possivel alocar disciplina em uma turma inativa.';
    end if;
    if coalesce(v_disc_ativa, false) = false then
      raise exception 'Nao e possivel alocar uma disciplina inativa.';
    end if;
  end if;

  -- Verifica se a disciplina pertence à grade curricular do curso da turma
  select exists (
    select 1
    from public.grades_curriculares gc
    where gc.curso_id = v_turma_curso_id
      and gc.disciplina_id = new.disciplina_id
  ) into v_na_grade;

  if not v_na_grade then
    raise exception 'A disciplina selecionada nao compoe a grade curricular do curso desta turma.';
  end if;

  if new.professor_id is not null then
    select p.ativo into v_prof_ativo
    from public.professores prof
    join public.perfis p on p.id = prof.perfil_id
    where prof.id = new.professor_id;

    if coalesce(v_prof_ativo, false) = false then
      raise exception 'Nao e possivel alocar docente inativo a turma.';
    end if;
  end if;

  if tg_op = 'UPDATE' and (new.turma_id is distinct from old.turma_id or new.disciplina_id is distinct from old.disciplina_id) then
    select (
      exists (select 1 from public.avaliacoes av where av.turma_disciplina_id = new.id)
      or exists (select 1 from public.frequencias f where f.turma_disciplina_id = new.id)
    ) into v_tem_registros;

    if v_tem_registros then
      raise exception 'Nao e possivel alterar turma ou disciplina apos o lancamento de avaliacoes ou frequencias.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_turmas_disciplinas_consistencia on public.turmas_disciplinas;
create trigger trg_turmas_disciplinas_consistencia
  before insert or update on public.turmas_disciplinas
  for each row execute function public.validar_turma_disciplina_consistencia();

-- 8.8 Consistência de MATRÍCULAS (Aluno e Turma devem pertencer ao mesmo Curso)
create or replace function public.validar_matricula_consistencia()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_aluno_curso_id uuid;
  v_aluno_status text;
  v_turma_curso_id uuid;
  v_turma_ativa boolean;
begin
  select a.curso_id, a.status_academico
  into v_aluno_curso_id, v_aluno_status
  from public.alunos a
  where a.id = new.aluno_id;

  select t.curso_id, t.ativa
  into v_turma_curso_id, v_turma_ativa
  from public.turmas t
  where t.id = new.turma_id;

  if v_aluno_curso_id is distinct from v_turma_curso_id then
    raise exception 'Inconsistencia academica: o aluno nao pertence ao mesmo curso da turma selecionada.';
  end if;

  if new.status = 'ativa' then
    if coalesce(v_turma_ativa, false) = false then
      raise exception 'Nao e possivel efetivar matricula ativa em turma inativa.';
    end if;
    if v_aluno_status <> 'ativo' then
      raise exception 'Nao e possivel efetivar matricula ativa para aluno com situacao academica nao ativa.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_matriculas_consistencia on public.matriculas;
create trigger trg_matriculas_consistencia
  before insert or update on public.matriculas
  for each row execute function public.validar_matricula_consistencia();

-- 8.9 Consistência de AVALIAÇÕES (Impede reduzir nota_maxima abaixo das notas já lançadas)
create or replace function public.validar_avaliacao_consistencia()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_maior_nota numeric(5,2);
  v_tem_notas boolean;
begin
  if new.nota_maxima <= 0 or new.peso <= 0 then
    raise exception 'Peso e nota maxima da avaliacao devem ser maiores que zero.';
  end if;

  if tg_op = 'UPDATE' then
    if new.turma_disciplina_id is distinct from old.turma_disciplina_id then
      select exists (select 1 from public.notas n where n.avaliacao_id = new.id)
      into v_tem_notas;
      if v_tem_notas then
        raise exception 'Nao e possivel transferir a avaliacao para outra turma/disciplina apos lancamento de notas.';
      end if;
    end if;

    if new.nota_maxima < old.nota_maxima then
      select max(n.valor) into v_maior_nota
      from public.notas n
      where n.avaliacao_id = new.id;

      if v_maior_nota is not null and v_maior_nota > new.nota_maxima then
        raise exception 'Nao e possivel reduzir a nota maxima (%) abaixo da maior nota ja lancada (%).', new.nota_maxima, v_maior_nota;
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_avaliacoes_consistencia on public.avaliacoes;
create trigger trg_avaliacoes_consistencia
  before insert or update on public.avaliacoes
  for each row execute function public.validar_avaliacao_consistencia();

-- 8.10 Consistência de NOTAS (Nota <= nota_maxima + Aluno matriculado na turma/disciplina)
create or replace function public.validar_nota_consistencia()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_nota_maxima numeric(5,2);
  v_td_id uuid;
  v_prof_responsavel_id uuid;
  v_prof_chamador_id uuid;
begin
  select av.nota_maxima, av.turma_disciplina_id
  into v_nota_maxima, v_td_id
  from public.avaliacoes av
  where av.id = new.avaliacao_id;

  if v_nota_maxima is null then
    raise exception 'Avaliacao nao encontrada.';
  end if;

  if new.valor < 0 or new.valor > v_nota_maxima then
    raise exception 'A nota informada (%) deve estar entre 0 e a nota maxima da avaliacao (%).', new.valor, v_nota_maxima;
  end if;

  if not public.aluno_matriculado_ativo_em_td(new.aluno_id, v_td_id) then
    raise exception 'O aluno nao possui matricula ativa na turma desta avaliacao.';
  end if;

  select td.professor_id into v_prof_responsavel_id
  from public.turmas_disciplinas td
  where td.id = v_td_id;

  if public.eh_professor_ativo() then
    select prof.id into v_prof_chamador_id
    from public.professores prof
    where prof.perfil_id = auth.uid();

    if v_prof_responsavel_id is distinct from v_prof_chamador_id then
      raise exception 'Professor nao autorizado a lancar notas nesta disciplina.';
    end if;

    new.lancado_por := v_prof_chamador_id;
  elsif new.lancado_por is null then
    new.lancado_por := v_prof_responsavel_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notas_consistencia on public.notas;
create trigger trg_notas_consistencia
  before insert or update on public.notas
  for each row execute function public.validar_nota_consistencia();

-- 8.11 Consistência de FREQUÊNCIAS (Aluno matriculado na turma/disciplina + professor responsável)
create or replace function public.validar_frequencia_consistencia()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_prof_responsavel_id uuid;
  v_prof_chamador_id uuid;
begin
  if not public.aluno_matriculado_ativo_em_td(new.aluno_id, new.turma_disciplina_id) then
    raise exception 'O aluno nao possui matricula ativa na turma desta disciplina.';
  end if;

  select td.professor_id into v_prof_responsavel_id
  from public.turmas_disciplinas td
  where td.id = new.turma_disciplina_id;

  if public.eh_professor_ativo() then
    select prof.id into v_prof_chamador_id
    from public.professores prof
    where prof.perfil_id = auth.uid();

    if v_prof_responsavel_id is distinct from v_prof_chamador_id then
      raise exception 'Professor nao autorizado a registrar frequencia nesta disciplina.';
    end if;

    new.registrado_por := v_prof_chamador_id;
  elsif new.registrado_por is null then
    new.registrado_por := v_prof_responsavel_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_frequencias_consistencia on public.frequencias;
create trigger trg_frequencias_consistencia
  before insert or update on public.frequencias
  for each row execute function public.validar_frequencia_consistencia();

revoke all on function public.proteger_insercao_contato() from public;
revoke all on function public.proteger_insercao_inscricao() from public;
revoke all on function public.validar_aluno_consistencia() from public;
revoke all on function public.validar_professor_consistencia() from public;
revoke all on function public.validar_turma_consistencia() from public;
revoke all on function public.validar_grade_consistencia() from public;
revoke all on function public.validar_grade_em_uso() from public;
revoke all on function public.validar_turma_disciplina_consistencia() from public;
revoke all on function public.validar_matricula_consistencia() from public;
revoke all on function public.validar_avaliacao_consistencia() from public;
revoke all on function public.validar_nota_consistencia() from public;
revoke all on function public.validar_frequencia_consistencia() from public;

-- -----------------------------------------------------------------------------
-- 9. PRIVILÉGIOS EXPLÍCITOS (GRANT / REVOKE — MENOR PRIVILÉGIO)
-- -----------------------------------------------------------------------------

-- Revoga qualquer privilégio padrão amplo antes de conceder explicitamente
revoke all on public.perfis from public, anon, authenticated;
revoke all on public.categorias_cursos from public, anon, authenticated;
revoke all on public.cursos from public, anon, authenticated;
revoke all on public.disciplinas from public, anon, authenticated;
revoke all on public.grades_curriculares from public, anon, authenticated;
revoke all on public.noticias from public, anon, authenticated;
revoke all on public.eventos from public, anon, authenticated;
revoke all on public.contatos from public, anon, authenticated;
revoke all on public.inscricoes from public, anon, authenticated;
revoke all on public.alunos from public, anon, authenticated;
revoke all on public.professores from public, anon, authenticated;
revoke all on public.turmas from public, anon, authenticated;
revoke all on public.turmas_disciplinas from public, anon, authenticated;
revoke all on public.matriculas from public, anon, authenticated;
revoke all on public.avaliacoes from public, anon, authenticated;
revoke all on public.notas from public, anon, authenticated;
revoke all on public.frequencias from public, anon, authenticated;

-- Público anônimo (anon): somente leitura do catálogo/notícias/eventos e envio de formulários públicos
grant select on public.categorias_cursos to anon;
grant select on public.cursos to anon;
grant select on public.disciplinas to anon;
grant select on public.grades_curriculares to anon;
grant select on public.noticias to anon;
grant select on public.eventos to anon;

grant insert (nome_completo, email, mensagem, status) on public.contatos to anon;
grant insert (nome_completo, email, telefone, curso_id, modalidade, turno_preferencia, status) on public.inscricoes to anon;

-- Usuários autenticados (authenticated): acesso limitado pelas políticas RLS
grant select, insert, update, delete on public.perfis to authenticated;
grant select, insert, update, delete on public.categorias_cursos to authenticated;
grant select, insert, update, delete on public.cursos to authenticated;
grant select, insert, update, delete on public.disciplinas to authenticated;
grant select, insert, update, delete on public.grades_curriculares to authenticated;
grant select, insert, update, delete on public.noticias to authenticated;
grant select, insert, update, delete on public.eventos to authenticated;
grant select, insert, update, delete on public.contatos to authenticated;
grant select, insert, update, delete on public.inscricoes to authenticated;
grant select, insert, update, delete on public.alunos to authenticated;
grant select, insert, update, delete on public.professores to authenticated;
grant select, insert, update, delete on public.turmas to authenticated;
grant select, insert, update, delete on public.turmas_disciplinas to authenticated;
grant select, insert, update, delete on public.matriculas to authenticated;
grant select, insert, update, delete on public.avaliacoes to authenticated;
grant select, insert, update, delete on public.notas to authenticated;
grant select, insert, update, delete on public.frequencias to authenticated;

-- -----------------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY (RLS) EM TODAS AS TABELAS (IDEMPOTENTE)
-- -----------------------------------------------------------------------------
alter table public.perfis enable row level security;
alter table public.categorias_cursos enable row level security;
alter table public.cursos enable row level security;
alter table public.disciplinas enable row level security;
alter table public.grades_curriculares enable row level security;
alter table public.noticias enable row level security;
alter table public.eventos enable row level security;
alter table public.contatos enable row level security;
alter table public.inscricoes enable row level security;
alter table public.alunos enable row level security;
alter table public.professores enable row level security;
alter table public.turmas enable row level security;
alter table public.turmas_disciplinas enable row level security;
alter table public.matriculas enable row level security;
alter table public.avaliacoes enable row level security;
alter table public.notas enable row level security;
alter table public.frequencias enable row level security;

-- PERFIS
drop policy if exists "perfis_select_proprio_ou_staff" on public.perfis;
drop policy if exists "perfis_select_autorizado" on public.perfis;
create policy "perfis_select_autorizado" on public.perfis
  for select to authenticated using (
    id = auth.uid()
    or public.eh_staff()
    or public.professor_pode_ver_perfil(id)
    or public.aluno_pode_ver_perfil(id)
  );

drop policy if exists "perfis_insert_admin" on public.perfis;
create policy "perfis_insert_admin" on public.perfis
  for insert to authenticated with check (public.eh_administrador());

drop policy if exists "perfis_update_proprio_ou_admin" on public.perfis;
create policy "perfis_update_proprio_ou_admin" on public.perfis
  for update to authenticated
  using ((id = auth.uid() and public.usuario_ativo()) or public.eh_administrador())
  with check ((id = auth.uid() and public.usuario_ativo()) or public.eh_administrador());

drop policy if exists "perfis_delete_admin" on public.perfis;
create policy "perfis_delete_admin" on public.perfis
  for delete to authenticated using (public.eh_administrador());

-- CATEGORIAS DE CURSOS
drop policy if exists "categorias_select_publico" on public.categorias_cursos;
create policy "categorias_select_publico" on public.categorias_cursos
  for select to anon, authenticated using (ativo = true or public.eh_staff());

drop policy if exists "categorias_gerenciar_admin" on public.categorias_cursos;
create policy "categorias_gerenciar_admin" on public.categorias_cursos
  for all to authenticated
  using (public.eh_administrador())
  with check (public.eh_administrador());

-- CURSOS
drop policy if exists "cursos_select_publico" on public.cursos;
create policy "cursos_select_publico" on public.cursos
  for select to anon, authenticated using (ativo = true or public.eh_staff());

drop policy if exists "cursos_gerenciar_admin" on public.cursos;
create policy "cursos_gerenciar_admin" on public.cursos
  for all to authenticated
  using (public.eh_administrador())
  with check (public.eh_administrador());

-- DISCIPLINAS
drop policy if exists "disciplinas_select_autenticado_ou_publico" on public.disciplinas;
create policy "disciplinas_select_autenticado_ou_publico" on public.disciplinas
  for select to anon, authenticated using (ativo = true or public.eh_staff());

drop policy if exists "disciplinas_gerenciar_admin" on public.disciplinas;
create policy "disciplinas_gerenciar_admin" on public.disciplinas
  for all to authenticated
  using (public.eh_administrador())
  with check (public.eh_administrador());

-- GRADES CURRICULARES
drop policy if exists "grades_select_publico" on public.grades_curriculares;
create policy "grades_select_publico" on public.grades_curriculares
  for select to anon, authenticated using (
    public.eh_staff()
    or exists (
      select 1 from public.cursos c
      where c.id = grades_curriculares.curso_id and c.ativo = true
    )
  );

drop policy if exists "grades_gerenciar_admin" on public.grades_curriculares;
create policy "grades_gerenciar_admin" on public.grades_curriculares
  for all to authenticated
  using (public.eh_administrador())
  with check (public.eh_administrador());

-- NOTÍCIAS
drop policy if exists "noticias_select_publico" on public.noticias;
create policy "noticias_select_publico" on public.noticias
  for select to anon, authenticated using (publicado = true or public.eh_staff());

drop policy if exists "noticias_gerenciar_admin" on public.noticias;
create policy "noticias_gerenciar_admin" on public.noticias
  for all to authenticated
  using (public.eh_administrador())
  with check (public.eh_administrador());

-- EVENTOS
drop policy if exists "eventos_select_publico" on public.eventos;
create policy "eventos_select_publico" on public.eventos
  for select to anon, authenticated using (publicado = true or public.eh_staff());

drop policy if exists "eventos_gerenciar_admin" on public.eventos;
create policy "eventos_gerenciar_admin" on public.eventos
  for all to authenticated
  using (public.eh_administrador())
  with check (public.eh_administrador());

-- CONTATOS (Público apenas insere com status 'novo'; Staff consulta e atualiza)
drop policy if exists "contatos_insert_publico" on public.contatos;
create policy "contatos_insert_publico" on public.contatos
  for insert to anon, authenticated
  with check (
    public.eh_staff()
    or (
      status = 'novo'
      and observacao_interna is null
      and respondido_por is null
    )
  );

drop policy if exists "contatos_select_staff" on public.contatos;
create policy "contatos_select_staff" on public.contatos
  for select to authenticated using (public.eh_staff());

drop policy if exists "contatos_update_staff" on public.contatos;
create policy "contatos_update_staff" on public.contatos
  for update to authenticated
  using (public.eh_staff())
  with check (public.eh_staff());

drop policy if exists "contatos_delete_admin" on public.contatos;
create policy "contatos_delete_admin" on public.contatos
  for delete to authenticated using (public.eh_administrador());

-- INSCRIÇÕES (Público apenas insere com status 'pendente'; Staff consulta e atualiza)
drop policy if exists "inscricoes_insert_publico" on public.inscricoes;
create policy "inscricoes_insert_publico" on public.inscricoes
  for insert to anon, authenticated
  with check (
    public.eh_staff()
    or (
      status = 'pendente'
      and observacoes is null
      and analisado_por is null
    )
  );

drop policy if exists "inscricoes_select_staff" on public.inscricoes;
create policy "inscricoes_select_staff" on public.inscricoes
  for select to authenticated using (public.eh_staff());

drop policy if exists "inscricoes_update_staff" on public.inscricoes;
create policy "inscricoes_update_staff" on public.inscricoes
  for update to authenticated
  using (public.eh_staff())
  with check (public.eh_staff());

drop policy if exists "inscricoes_delete_admin" on public.inscricoes;
create policy "inscricoes_delete_admin" on public.inscricoes
  for delete to authenticated using (public.eh_administrador());

-- ALUNOS (Sem recursão via funções SECURITY DEFINER e exigindo usuário ativo)
drop policy if exists "alunos_select_autorizado" on public.alunos;
create policy "alunos_select_autorizado" on public.alunos
  for select to authenticated using (
    public.eh_staff()
    or (public.eh_aluno_ativo() and perfil_id = auth.uid())
    or public.professor_leciona_aluno(id)
  );

drop policy if exists "alunos_gerenciar_staff" on public.alunos;
create policy "alunos_gerenciar_staff" on public.alunos
  for all to authenticated
  using (public.eh_staff())
  with check (public.eh_staff());

-- PROFESSORES (Staff, próprio docente ativo ou aluno ativo de suas turmas)
drop policy if exists "professores_select_autenticado" on public.professores;
create policy "professores_select_autenticado" on public.professores
  for select to authenticated using (
    public.eh_staff()
    or (public.eh_professor_ativo() and perfil_id = auth.uid())
    or public.aluno_pode_ver_professor(id)
  );

drop policy if exists "professores_gerenciar_admin" on public.professores;
create policy "professores_gerenciar_admin" on public.professores
  for all to authenticated
  using (public.eh_administrador())
  with check (public.eh_administrador());

-- TURMAS (Somente staff, professor da turma ou aluno matriculado — todos ativos)
drop policy if exists "turmas_select_autenticado" on public.turmas;
create policy "turmas_select_autenticado" on public.turmas
  for select to authenticated using (
    public.eh_staff()
    or public.professor_leciona_turma(id)
    or public.aluno_matriculado_em_turma(id)
  );

drop policy if exists "turmas_gerenciar_staff" on public.turmas;
create policy "turmas_gerenciar_staff" on public.turmas
  for all to authenticated
  using (public.eh_staff())
  with check (public.eh_staff());

-- TURMAS_DISCIPLINAS (Somente staff, professor responsável ou aluno matriculado — todos ativos)
drop policy if exists "turmas_disciplinas_select_autenticado" on public.turmas_disciplinas;
create policy "turmas_disciplinas_select_autenticado" on public.turmas_disciplinas
  for select to authenticated using (
    public.eh_staff()
    or public.professor_leciona_td(id)
    or public.aluno_matriculado_em_td(id)
  );

drop policy if exists "turmas_disciplinas_gerenciar_staff" on public.turmas_disciplinas;
create policy "turmas_disciplinas_gerenciar_staff" on public.turmas_disciplinas
  for all to authenticated
  using (public.eh_staff())
  with check (public.eh_staff());

-- MATRÍCULAS (Sem recursão via funções SECURITY DEFINER)
drop policy if exists "matriculas_select_autorizado" on public.matriculas;
create policy "matriculas_select_autorizado" on public.matriculas
  for select to authenticated using (
    public.eh_staff()
    or public.aluno_pertence_usuario(aluno_id)
    or public.professor_leciona_turma(turma_id)
  );

drop policy if exists "matriculas_gerenciar_staff" on public.matriculas;
create policy "matriculas_gerenciar_staff" on public.matriculas
  for all to authenticated
  using (public.eh_staff())
  with check (public.eh_staff());

-- AVALIAÇÕES
drop policy if exists "avaliacoes_select_autorizado" on public.avaliacoes;
create policy "avaliacoes_select_autorizado" on public.avaliacoes
  for select to authenticated using (
    public.eh_staff()
    or public.professor_leciona_td(turma_disciplina_id)
    or public.aluno_matriculado_em_td(turma_disciplina_id)
  );

drop policy if exists "avaliacoes_gerenciar_professor_ou_staff" on public.avaliacoes;
create policy "avaliacoes_gerenciar_professor_ou_staff" on public.avaliacoes
  for all to authenticated
  using (
    public.eh_staff()
    or public.professor_leciona_td(turma_disciplina_id)
  )
  with check (
    public.eh_staff()
    or public.professor_leciona_td(turma_disciplina_id)
  );

-- NOTAS (Professor só lança/edita notas de alunos matriculados na turma/disciplina sob sua responsabilidade)
drop policy if exists "notas_select_autorizado" on public.notas;
create policy "notas_select_autorizado" on public.notas
  for select to authenticated using (
    public.eh_staff()
    or public.aluno_pertence_usuario(aluno_id)
    or (
      public.professor_leciona_avaliacao(avaliacao_id)
      and public.aluno_matriculado_em_avaliacao(aluno_id, avaliacao_id)
    )
  );

drop policy if exists "notas_gerenciar_professor_ou_staff" on public.notas;
create policy "notas_gerenciar_professor_ou_staff" on public.notas
  for all to authenticated
  using (
    public.eh_staff()
    or (
      public.professor_leciona_avaliacao(avaliacao_id)
      and public.aluno_matriculado_em_avaliacao(aluno_id, avaliacao_id)
    )
  )
  with check (
    public.eh_staff()
    or (
      public.professor_leciona_avaliacao(avaliacao_id)
      and public.aluno_matriculado_ativo_em_avaliacao(aluno_id, avaliacao_id)
    )
  );

-- FREQUÊNCIAS (Professor só registra/edita frequência de alunos matriculados na turma/disciplina sob sua responsabilidade)
drop policy if exists "frequencias_select_autorizado" on public.frequencias;
create policy "frequencias_select_autorizado" on public.frequencias
  for select to authenticated using (
    public.eh_staff()
    or public.aluno_pertence_usuario(aluno_id)
    or (
      public.professor_leciona_td(turma_disciplina_id)
      and public.aluno_matriculado_em_td_por_id(aluno_id, turma_disciplina_id)
    )
  );

drop policy if exists "frequencias_gerenciar_professor_ou_staff" on public.frequencias;
create policy "frequencias_gerenciar_professor_ou_staff" on public.frequencias
  for all to authenticated
  using (
    public.eh_staff()
    or (
      public.professor_leciona_td(turma_disciplina_id)
      and public.aluno_matriculado_em_td_por_id(aluno_id, turma_disciplina_id)
    )
  )
  with check (
    public.eh_staff()
    or (
      public.professor_leciona_td(turma_disciplina_id)
      and public.aluno_matriculado_ativo_em_td(aluno_id, turma_disciplina_id)
    )
  );

-- -----------------------------------------------------------------------------
-- 11. SUPABASE STORAGE (BUCKET PARA IMAGENS DE CURSOS E NOTÍCIAS)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'unes-media',
  'unes-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "unes_media_public_read" on storage.objects;
create policy "unes_media_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'unes-media');

drop policy if exists "unes_media_admin_upload" on storage.objects;
create policy "unes_media_admin_upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'unes-media' and public.eh_administrador());

drop policy if exists "unes_media_admin_update" on storage.objects;
create policy "unes_media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'unes-media' and public.eh_administrador())
  with check (bucket_id = 'unes-media' and public.eh_administrador());

drop policy if exists "unes_media_admin_delete" on storage.objects;
create policy "unes_media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'unes-media' and public.eh_administrador());
