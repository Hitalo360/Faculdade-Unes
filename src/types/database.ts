export type UserRole = 'administrador' | 'secretaria' | 'professor' | 'aluno';

export type ContactStatus = 'novo' | 'em_atendimento' | 'respondido' | 'arquivado';

export type EnrollmentRequestStatus =
  | 'pendente'
  | 'em_analise'
  | 'contato_realizado'
  | 'aprovada'
  | 'cancelada';

export type MatriculationStatus = 'ativa' | 'trancada' | 'concluida' | 'cancelada';

export interface Perfil {
  id: string;
  email: string;
  nome_completo: string;
  perfil: UserRole;
  telefone?: string | null;
  ativo: boolean;
  criado_em?: string;
  atualizado_em?: string;
}

export interface CategoriaCurso {
  id: string;
  slug: string;
  nome: string;
  descricao?: string | null;
  ordem: number;
  ativo: boolean;
}

export interface CursoFaq {
  pergunta: string;
  resposta: string;
}

export interface Disciplina {
  id: string;
  codigo: string;
  nome: string;
  carga_horaria: number;
  ementa?: string | null;
  ativo: boolean;
}

export interface GradeCurricularItem {
  id: string;
  curso_id: string;
  disciplina_id: string;
  semestre: number;
  obrigatoria: boolean;
  ordem: number;
  disciplina?: Disciplina;
}

export interface Curso {
  id: string;
  categoria_id: string;
  categoria_slug?: string;
  categoria_nome?: string;
  slug: string;
  nome: string;
  tipo_formacao: string;
  duracao: string;
  descricao: string;
  apresentacao: string;
  objetivos: string[];
  modalidade_proposta: string;
  turno_padrao: string;
  perfil_profissional: string;
  areas_atuacao: string[];
  competencias: string[];
  mercado_trabalho: string;
  faqs: CursoFaq[];
  icone: string;
  imagem_url?: string | null;
  ativo: boolean;
  ordem: number;
  categoria?: CategoriaCurso;
  grades?: GradeCurricularItem[];
}

export interface Noticia {
  id: string;
  slug: string;
  categoria: string;
  titulo: string;
  resumo: string;
  conteudo: string;
  imagem_url?: string | null;
  publicado_em: string;
  publicado: boolean;
}

export interface Evento {
  id: string;
  slug: string;
  titulo: string;
  categoria: string;
  descricao: string;
  local: string;
  data_inicio: string;
  data_fim?: string | null;
  imagem_url?: string | null;
  publicado: boolean;
}

export interface Contato {
  id: string;
  nome_completo: string;
  email: string;
  mensagem: string;
  status: ContactStatus;
  observacao_interna?: string | null;
  criado_em: string;
}

export interface Inscricao {
  id: string;
  nome_completo: string;
  email: string;
  telefone: string;
  curso_id: string;
  modalidade: string;
  turno_preferencia: 'Manhã' | 'Tarde' | 'Noite';
  status: EnrollmentRequestStatus;
  observacoes?: string | null;
  criado_em: string;
  curso?: { id: string; nome: string; slug: string };
}

export interface Aluno {
  id: string;
  perfil_id: string;
  ra: string;
  curso_id: string;
  status_academico: 'ativo' | 'trancado' | 'formado' | 'inativo';
  data_ingresso: string;
  perfil?: Perfil;
  curso?: { id: string; nome: string; tipo_formacao: string };
}

export interface Professor {
  id: string;
  perfil_id: string;
  registro_docente: string;
  titulacao: string;
  area_atuacao: string;
  perfil?: Perfil;
}

export interface Turma {
  id: string;
  codigo: string;
  nome: string;
  curso_id: string;
  semestre_letivo: string;
  turno: 'Manhã' | 'Tarde' | 'Noite';
  ativa: boolean;
  curso?: { id: string; nome: string };
}

export interface TurmaDisciplina {
  id: string;
  turma_id: string;
  disciplina_id: string;
  professor_id?: string | null;
  sala?: string | null;
  horario?: string | null;
  turma?: Turma;
  disciplina?: Disciplina;
  professor?: Professor;
}

export interface Matricula {
  id: string;
  aluno_id: string;
  turma_id: string;
  status: MatriculationStatus;
  data_matricula: string;
  aluno?: Aluno;
  turma?: Turma;
}

export interface Avaliacao {
  id: string;
  turma_disciplina_id: string;
  titulo: string;
  peso: number;
  nota_maxima: number;
  data_avaliacao: string;
}

export interface Nota {
  id: string;
  avaliacao_id: string;
  aluno_id: string;
  valor: number;
  observacao?: string | null;
  avaliacao?: Avaliacao & { turma_disciplina?: TurmaDisciplina };
}

export interface Frequencia {
  id: string;
  turma_disciplina_id: string;
  aluno_id: string;
  data_aula: string;
  presente: boolean;
  justificativa?: string | null;
}
