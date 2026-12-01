import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { CategoriaCurso, Curso, Evento, Noticia } from '../types/database';

const SUBMISSION_COOLDOWN_MS = 20_000;
const lastSubmitTimestamps: Record<'contato' | 'inscricao', number> = {
  contato: 0,
  inscricao: 0,
};

function normalizeCourseRow(row: Record<string, unknown>): Curso {
  const cat = row.categoria as { id?: string; slug?: string; nome?: string } | undefined;
  const gradesRaw = Array.isArray(row.grades) ? row.grades : [];
  return {
    id: String(row.id),
    categoria_id: String(row.categoria_id),
    categoria_slug: cat?.slug ?? (row.categoria_slug as string | undefined),
    categoria_nome: cat?.nome ?? (row.categoria_nome as string | undefined),
    slug: String(row.slug),
    nome: String(row.nome),
    tipo_formacao: String(row.tipo_formacao),
    duracao: String(row.duracao),
    descricao: String(row.descricao),
    apresentacao: String(row.apresentacao),
    objetivos: Array.isArray(row.objetivos) ? row.objetivos.map(String) : [],
    modalidade_proposta: String(row.modalidade_proposta ?? ''),
    turno_padrao: String(row.turno_padrao ?? ''),
    perfil_profissional: String(row.perfil_profissional ?? ''),
    areas_atuacao: Array.isArray(row.areas_atuacao) ? row.areas_atuacao.map(String) : [],
    competencias: Array.isArray(row.competencias) ? row.competencias.map(String) : [],
    mercado_trabalho: String(row.mercado_trabalho ?? ''),
    faqs: Array.isArray(row.faqs) ? (row.faqs as Curso['faqs']) : [],
    icone: String(row.icone ?? 'cpu'),
    imagem_url: (row.imagem_url as string | null) ?? null,
    ativo: Boolean(row.ativo),
    ordem: Number(row.ordem ?? 0),
    grades: gradesRaw
      .map((g: Record<string, unknown>) => ({
        id: String(g.id),
        curso_id: String(g.curso_id),
        disciplina_id: String(g.disciplina_id),
        semestre: Number(g.semestre ?? 1),
        obrigatoria: Boolean(g.obrigatoria ?? true),
        ordem: Number(g.ordem ?? 0),
        disciplina: g.disciplina as NonNullable<Curso['grades']>[number]['disciplina'],
      }))
      .filter((g) => !g.disciplina || g.disciplina.ativo !== false)
      .sort((a, b) => a.semestre - b.semestre || a.ordem - b.ordem),
  };
}

export async function fetchCategories(): Promise<{
  categories: CategoriaCurso[];
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      categories: [],
      error: 'Não foi possível conectar ao catálogo acadêmico no momento.',
    };
  }

  const { data, error } = await supabase
    .from('categorias_cursos')
    .select('*')
    .eq('ativo', true)
    .order('ordem', { ascending: true });

  if (error || !data) {
    return {
      categories: [],
      error: 'Não foi possível carregar as modalidades de ensino. Tente novamente em instantes.',
    };
  }

  return { categories: data as CategoriaCurso[], error: null };
}

export async function fetchCourses(): Promise<{
  courses: Curso[];
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      courses: [],
      error: 'Não foi possível conectar ao catálogo de cursos no momento.',
    };
  }

  const { data, error } = await supabase
    .from('cursos')
    .select(
      `
      *,
      categoria:categorias_cursos(id, slug, nome),
      grades:grades_curriculares(
        id, curso_id, disciplina_id, semestre, obrigatoria, ordem,
        disciplina:disciplinas(id, codigo, nome, carga_horaria, ementa, ativo)
      )
    `
    )
    .eq('ativo', true)
    .order('ordem', { ascending: true });

  if (error || !data) {
    return {
      courses: [],
      error: 'Não foi possível carregar os cursos no momento. Tente novamente em instantes.',
    };
  }

  return {
    courses: data.map((row) => normalizeCourseRow(row as Record<string, unknown>)),
    error: null,
  };
}

export async function fetchCourseBySlug(slug: string): Promise<{
  course: Curso | null;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      course: null,
      error: 'Não foi possível conectar ao catálogo de cursos no momento.',
    };
  }

  const { data, error } = await supabase
    .from('cursos')
    .select(
      `
      *,
      categoria:categorias_cursos(id, slug, nome),
      grades:grades_curriculares(
        id, curso_id, disciplina_id, semestre, obrigatoria, ordem,
        disciplina:disciplinas(id, codigo, nome, carga_horaria, ementa, ativo)
      )
    `
    )
    .eq('slug', slug)
    .eq('ativo', true)
    .maybeSingle();

  if (error) {
    return {
      course: null,
      error: 'Não foi possível carregar os detalhes do curso. Tente novamente em instantes.',
    };
  }

  if (!data) {
    return { course: null, error: null };
  }

  return {
    course: normalizeCourseRow(data as Record<string, unknown>),
    error: null,
  };
}

export async function fetchNews(): Promise<{
  news: Noticia[];
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      news: [],
      error: 'Não foi possível conectar ao portal de notícias no momento.',
    };
  }

  const { data, error } = await supabase
    .from('noticias')
    .select('*')
    .eq('publicado', true)
    .order('publicado_em', { ascending: false });

  if (error || !data) {
    return {
      news: [],
      error: 'Não foi possível carregar as notícias no momento. Tente novamente em instantes.',
    };
  }

  return { news: data as Noticia[], error: null };
}

export async function fetchNewsBySlug(slug: string): Promise<{
  noticia: Noticia | null;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      noticia: null,
      error: 'Não foi possível conectar ao portal de notícias no momento.',
    };
  }

  const { data, error } = await supabase
    .from('noticias')
    .select('*')
    .eq('slug', slug)
    .eq('publicado', true)
    .maybeSingle();

  if (error) {
    return {
      noticia: null,
      error: 'Não foi possível carregar a publicação solicitada. Tente novamente em instantes.',
    };
  }

  return { noticia: (data as Noticia | null) ?? null, error: null };
}

export async function fetchEvents(): Promise<{
  events: Evento[];
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      events: [],
      error: 'Não foi possível conectar à agenda de eventos no momento.',
    };
  }

  const { data, error } = await supabase
    .from('eventos')
    .select('*')
    .eq('publicado', true)
    .order('data_inicio', { ascending: true });

  if (error || !data) {
    return {
      events: [],
      error: 'Não foi possível carregar os eventos no momento. Tente novamente em instantes.',
    };
  }

  return { events: data as Evento[], error: null };
}

export interface ContactSubmissionResult {
  ok: boolean;
  persisted: boolean;
  message: string;
}

function mapPublicSubmissionError(rawMessage: string | undefined, fallback: string): string {
  if (!rawMessage) return fallback;
  const knownPrefixes = [
    'Aguarde alguns instantes',
    'Volume elevado',
    'Informe um endereco',
    'Informe um numero',
    'O curso selecionado nao esta ativo',
    'Ja existe uma solicitacao recente',
    'Limite temporario de inscricoes',
  ];
  if (knownPrefixes.some((prefix) => rawMessage.includes(prefix))) {
    return rawMessage;
  }
  return fallback;
}

export async function submitContactMessage(input: {
  nome_completo: string;
  email: string;
  mensagem: string;
  website?: string; // honeypot
}): Promise<ContactSubmissionResult> {
  if (input.website && input.website.trim().length > 0) {
    return {
      ok: true,
      persisted: false,
      message: 'Registro processado.',
    };
  }

  const now = Date.now();
  if (now - lastSubmitTimestamps.contato < SUBMISSION_COOLDOWN_MS) {
    return {
      ok: false,
      persisted: false,
      message: 'Aguarde alguns segundos antes de enviar outra mensagem.',
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      persisted: false,
      message: 'Serviço de atendimento temporariamente indisponível. Tente novamente em instantes.',
    };
  }

  const { error } = await supabase.from('contatos').insert({
    nome_completo: input.nome_completo.trim(),
    email: input.email.trim().toLowerCase(),
    mensagem: input.mensagem.trim(),
    status: 'novo',
  });

  if (error) {
    return {
      ok: false,
      persisted: false,
      message: mapPublicSubmissionError(
        error.message,
        'Não foi possível registrar sua mensagem no momento. Tente novamente em instantes.'
      ),
    };
  }

  lastSubmitTimestamps.contato = now;
  return {
    ok: true,
    persisted: true,
    message: 'Mensagem registrada com sucesso. Nossa equipe acadêmica fará o acompanhamento.',
  };
}

export interface EnrollmentSubmissionResult {
  ok: boolean;
  persisted: boolean;
  message: string;
}

export async function submitEnrollmentRequest(input: {
  nome_completo: string;
  email: string;
  telefone: string;
  curso_id: string;
  modalidade: string;
  turno_preferencia: 'Manhã' | 'Tarde' | 'Noite';
  website?: string; // honeypot
}): Promise<EnrollmentSubmissionResult> {
  if (input.website && input.website.trim().length > 0) {
    return { ok: true, persisted: false, message: 'Inscrição processada.' };
  }

  const now = Date.now();
  if (now - lastSubmitTimestamps.inscricao < SUBMISSION_COOLDOWN_MS) {
    return {
      ok: false,
      persisted: false,
      message: 'Aguarde alguns segundos antes de realizar um novo envio.',
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      persisted: false,
      message: 'Serviço de inscrições temporariamente indisponível. Tente novamente em instantes.',
    };
  }

  const { error } = await supabase.from('inscricoes').insert({
    nome_completo: input.nome_completo.trim(),
    email: input.email.trim().toLowerCase(),
    telefone: input.telefone.trim(),
    curso_id: input.curso_id,
    modalidade: input.modalidade,
    turno_preferencia: input.turno_preferencia,
    status: 'pendente',
  });

  if (error) {
    return {
      ok: false,
      persisted: false,
      message: mapPublicSubmissionError(
        error.message,
        'Não foi possível salvar sua inscrição no momento. Verifique os dados e tente novamente.'
      ),
    };
  }

  lastSubmitTimestamps.inscricao = now;
  return {
    ok: true,
    persisted: true,
    message: 'Pré-inscrição registrada com sucesso. A secretaria acadêmica analisará sua solicitação.',
  };
}
