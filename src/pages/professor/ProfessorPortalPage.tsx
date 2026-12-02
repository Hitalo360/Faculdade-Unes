import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ClipboardList,
  Edit2,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { UnesLogo } from '../../components/UnesLogo';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import type {
  Aluno,
  Avaliacao,
  Frequencia,
  Nota,
  Professor,
  TurmaDisciplina,
} from '../../types/database';
import {
  formatDecimalPtBr,
  formatGradeForInput,
  parseDecimalInput,
  validateGradeInput,
} from './gradeUtils';

type ProfessorSection =
  | 'overview'
  | 'classes'
  | 'evaluations'
  | 'grades'
  | 'attendance'
  | 'profile';

interface FeedbackState {
  type: 'success' | 'error';
  text: string;
}

interface RosterEnrollmentRow {
  turma_id: string;
  aluno: Aluno | null;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDatePtBr(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('pt-BR');
}

function formatDateLongPtBr(isoDate: string): string {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

const NAV_ITEMS: Array<{
  key: ProfessorSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { key: 'classes', label: 'Minhas turmas', icon: BookOpen },
  { key: 'evaluations', label: 'Avaliações', icon: ClipboardList },
  { key: 'grades', label: 'Lançamento de notas', icon: FileSpreadsheet },
  { key: 'attendance', label: 'Registro de frequência', icon: CalendarCheck },
  { key: 'profile', label: 'Meu perfil', icon: User },
];

export function ProfessorPortalPage() {
  const { profile, signOut, updatePassword, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [section, setSection] = useState<ProfessorSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Dados reais carregados do Supabase (restritos ao docente autenticado)
  const [professor, setProfessor] = useState<Professor | null>(null);
  const [offers, setOffers] = useState<TurmaDisciplina[]>([]);
  const [studentsByTurma, setStudentsByTurma] = useState<Record<string, Aluno[]>>({});
  const [allEvaluations, setAllEvaluations] = useState<Avaliacao[]>([]);
  const [allGrades, setAllGrades] = useState<Nota[]>([]);
  const [allAttendance, setAllAttendance] = useState<Frequencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Contexto ativo de turma/disciplina e filtros
  const [selectedOfferId, setSelectedOfferId] = useState('');
  const [overviewOfferFilter, setOverviewOfferFilter] = useState<string>('all');
  const [expandedClassId, setExpandedClassId] = useState<string | null>(null);

  // Estado de gerenciamento de avaliações
  const [evalModalOpen, setEvalModalOpen] = useState(false);
  const [editingEval, setEditingEval] = useState<Avaliacao | null>(null);
  const [evalForm, setEvalForm] = useState({
    titulo: '',
    data_avaliacao: getTodayIsoDate(),
    nota_maxima: '10',
    peso: '1',
  });
  const [savingEval, setSavingEval] = useState(false);
  const [evalToDelete, setEvalToDelete] = useState<Avaliacao | null>(null);
  const [deletingEval, setDeletingEval] = useState(false);

  // Estado de lançamento de notas
  const [selectedEvalId, setSelectedEvalId] = useState('');
  const [gradeInputs, setGradeInputs] = useState<Record<string, string>>({});
  const [gradeSearch, setGradeSearch] = useState('');
  const [savingGrades, setSavingGrades] = useState(false);

  // Estado de registro de frequência
  const [attendanceDate, setAttendanceDate] = useState(getTodayIsoDate());
  const [attendanceMap, setAttendanceMap] = useState<Record<string, boolean>>({});
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [savingAttendance, setSavingAttendance] = useState(false);

  // Estado do perfil docente
  const [profileName, setProfileName] = useState(profile?.nome_completo || '');
  const [profilePhone, setProfilePhone] = useState(profile?.telefone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Feedback global contextual
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  useEffect(() => {
    setProfileName(profile?.nome_completo || '');
    setProfilePhone(profile?.telefone || '');
  }, [profile?.nome_completo, profile?.telefone]);

  const loadPortalData = useCallback(async () => {
    if (!supabase || !profile?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);

    try {
      const { data: profData, error: profError } = await supabase
        .from('professores')
        .select('*')
        .eq('perfil_id', profile.id)
        .maybeSingle();

      if (profError) {
        setLoadError('Não foi possível consultar seu cadastro docente no momento.');
        return;
      }

      if (!profData) {
        setProfessor(null);
        setOffers([]);
        return;
      }

      setProfessor(profData as Professor);

      const { data: tdData, error: tdError } = await supabase
        .from('turmas_disciplinas')
        .select('*, turma:turmas(*, curso:cursos(id, nome)), disciplina:disciplinas(*)')
        .eq('professor_id', profData.id);

      if (tdError) {
        setLoadError('Não foi possível carregar suas turmas e disciplinas no momento.');
        return;
      }

      const loadedOffers = (tdData || []) as unknown as TurmaDisciplina[];
      setOffers(loadedOffers);

      if (loadedOffers.length === 0) {
        setStudentsByTurma({});
        setAllEvaluations([]);
        setAllGrades([]);
        setAllAttendance([]);
        setSelectedOfferId('');
        return;
      }

      setSelectedOfferId((prev) =>
        prev && loadedOffers.some((o) => o.id === prev) ? prev : loadedOffers[0].id
      );

      const turmaIds = Array.from(new Set(loadedOffers.map((o) => o.turma_id)));
      const offerIds = loadedOffers.map((o) => o.id);

      const [matRes, evalRes, freqRes] = await Promise.all([
        supabase
          .from('matriculas')
          .select(
            'turma_id, aluno:alunos(id, perfil_id, ra, curso_id, status_academico, data_ingresso, perfil:perfis(id, nome_completo, email, ativo))'
          )
          .in('turma_id', turmaIds)
          .eq('status', 'ativa'),
        supabase
          .from('avaliacoes')
          .select('*')
          .in('turma_disciplina_id', offerIds)
          .order('data_avaliacao', { ascending: true })
          .order('criado_em', { ascending: true }),
        supabase
          .from('frequencias')
          .select('*')
          .in('turma_disciplina_id', offerIds)
          .order('data_aula', { ascending: false }),
      ]);

      if (matRes.error || evalRes.error || freqRes.error) {
        setLoadError(
          'Ocorreu um erro ao carregar alunos, avaliações ou registros de frequência.'
        );
      }

      // Agrupa alunos ativos por turma sem duplicidades e em ordem alfabética
      const groupedStudents: Record<string, Aluno[]> = {};
      const seenPerTurma: Record<string, Set<string>> = {};

      for (const row of (matRes.data || []) as unknown as RosterEnrollmentRow[]) {
        const student = row.aluno;
        if (!student || student.status_academico !== 'ativo') continue;
        if (student.perfil && student.perfil.ativo === false) continue;

        if (!groupedStudents[row.turma_id]) {
          groupedStudents[row.turma_id] = [];
          seenPerTurma[row.turma_id] = new Set();
        }
        if (!seenPerTurma[row.turma_id].has(student.id)) {
          seenPerTurma[row.turma_id].add(student.id);
          groupedStudents[row.turma_id].push(student);
        }
      }

      for (const tid of Object.keys(groupedStudents)) {
        groupedStudents[tid].sort((a, b) =>
          (a.perfil?.nome_completo || a.ra).localeCompare(
            b.perfil?.nome_completo || b.ra,
            'pt-BR'
          )
        );
      }
      setStudentsByTurma(groupedStudents);

      const loadedEvals = (evalRes.data || []) as Avaliacao[];
      setAllEvaluations(loadedEvals);
      setAllAttendance((freqRes.data || []) as Frequencia[]);

      if (loadedEvals.length > 0) {
        const evalIds = loadedEvals.map((ev) => ev.id);
        const { data: notasData, error: notasError } = await supabase
          .from('notas')
          .select('id, avaliacao_id, aluno_id, valor, observacao')
          .in('avaliacao_id', evalIds);

        if (notasError) {
          setLoadError('Não foi possível carregar as notas lançadas no momento.');
        } else {
          setAllGrades((notasData || []) as Nota[]);
        }
      } else {
        setAllGrades([]);
      }
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  // Oferta selecionada atual e dados derivados da oferta
  const currentOffer = useMemo(
    () => offers.find((o) => o.id === selectedOfferId) ?? offers[0] ?? null,
    [offers, selectedOfferId]
  );

  const currentStudents = useMemo(
    () => (currentOffer ? studentsByTurma[currentOffer.turma_id] ?? [] : []),
    [currentOffer, studentsByTurma]
  );

  const currentEvaluations = useMemo(
    () =>
      currentOffer
        ? allEvaluations.filter((ev) => ev.turma_disciplina_id === currentOffer.id)
        : [],
    [allEvaluations, currentOffer]
  );

  useEffect(() => {
    setSelectedEvalId((prev) => {
      if (prev && currentEvaluations.some((ev) => ev.id === prev)) return prev;
      return currentEvaluations[0]?.id || '';
    });
  }, [currentEvaluations]);

  const selectedEvaluation = useMemo(
    () => currentEvaluations.find((ev) => ev.id === selectedEvalId) ?? null,
    [currentEvaluations, selectedEvalId]
  );

  // Mapa de notas salvas no Supabase para a avaliação selecionada (preserva 0 explicitamente)
  const savedGradesMap = useMemo(() => {
    const map: Record<string, number> = {};
    if (!selectedEvalId) return map;
    for (const n of allGrades) {
      if (n.avaliacao_id === selectedEvalId) {
        map[n.aluno_id] = Number(n.valor);
      }
    }
    return map;
  }, [allGrades, selectedEvalId]);

  // Sincroniza campos de entrada ao trocar de avaliação ou após salvar no banco
  useEffect(() => {
    if (!selectedEvalId) {
      setGradeInputs({});
      return;
    }
    const next: Record<string, string> = {};
    for (const s of currentStudents) {
      const saved = savedGradesMap[s.id];
      next[s.id] = formatGradeForInput(saved);
    }
    setGradeInputs(next);
  }, [selectedEvalId, currentStudents, savedGradesMap]);

  // Sincroniza chamada da data selecionada com registros reais do Supabase
  const currentAttendanceForOffer = useMemo(
    () =>
      currentOffer
        ? allAttendance.filter((f) => f.turma_disciplina_id === currentOffer.id)
        : [],
    [allAttendance, currentOffer]
  );

  const hasSavedCallForDate = useMemo(
    () => currentAttendanceForOffer.some((f) => f.data_aula === attendanceDate),
    [currentAttendanceForOffer, attendanceDate]
  );

  useEffect(() => {
    if (!currentOffer || !attendanceDate) return;
    const map: Record<string, boolean> = {};
    currentStudents.forEach((s) => {
      map[s.id] = true;
    });
    for (const f of currentAttendanceForOffer) {
      if (f.data_aula === attendanceDate) {
        map[f.aluno_id] = Boolean(f.presente);
      }
    }
    setAttendanceMap(map);
  }, [currentOffer, attendanceDate, currentStudents, currentAttendanceForOffer]);

  // ============================================================================
  // MÉTRICAS E GRÁFICOS DO DASHBOARD (100% DADOS REAIS DO SUPABASE)
  // ============================================================================
  const dashboardMetrics = useMemo(() => {
    const distinctTurmas = new Set(offers.map((o) => o.turma_id));
    const distinctDisciplines = new Set(offers.map((o) => o.disciplina_id));
    const distinctStudentIds = new Set<string>();
    for (const tid of distinctTurmas) {
      for (const st of studentsByTurma[tid] ?? []) {
        distinctStudentIds.add(st.id);
      }
    }

    const gradeKeys = new Set(allGrades.map((g) => `${g.avaliacao_id}::${g.aluno_id}`));
    let pendingGrades = 0;

    for (const ev of allEvaluations) {
      const offer = offers.find((o) => o.id === ev.turma_disciplina_id);
      if (!offer) continue;
      const roster = studentsByTurma[offer.turma_id] ?? [];
      for (const st of roster) {
        if (!gradeKeys.has(`${ev.id}::${st.id}`)) {
          pendingGrades += 1;
        }
      }
    }

    return {
      turmasCount: distinctTurmas.size,
      totalAlunos: distinctStudentIds.size,
      disciplinasCount: distinctDisciplines.size,
      avaliacoesCount: allEvaluations.length,
      notasPendentes: pendingGrades,
    };
  }, [offers, studentsByTurma, allEvaluations, allGrades]);

  const overviewEvalStats = useMemo(() => {
    const scopedEvals =
      overviewOfferFilter === 'all'
        ? allEvaluations
        : allEvaluations.filter((ev) => ev.turma_disciplina_id === overviewOfferFilter);

    return scopedEvals.map((ev) => {
      const offer = offers.find((o) => o.id === ev.turma_disciplina_id);
      const grades = allGrades.filter((g) => g.avaliacao_id === ev.id);
      const maxGrade = Number(ev.nota_maxima) || 10;
      const sum = grades.reduce((acc, item) => acc + Number(item.valor), 0);
      const avg = grades.length > 0 ? sum / grades.length : null;
      const pct = avg !== null ? Math.min(100, Math.max(0, (avg / maxGrade) * 100)) : 0;

      return {
        id: ev.id,
        titulo: ev.titulo,
        turmaCodigo: offer?.turma?.codigo || '',
        disciplinaNome: offer?.disciplina?.nome || '',
        data: ev.data_avaliacao,
        notaMaxima: maxGrade,
        count: grades.length,
        avg,
        pct,
      };
    });
  }, [allEvaluations, allGrades, offers, overviewOfferFilter]);

  const overviewAttendanceStats = useMemo(() => {
    const scoped =
      overviewOfferFilter === 'all'
        ? allAttendance
        : allAttendance.filter((f) => f.turma_disciplina_id === overviewOfferFilter);

    const total = scoped.length;
    const presentes = scoped.filter((f) => f.presente).length;
    const ausentes = total - presentes;
    const presentPct = total > 0 ? (presentes / total) * 100 : 0;
    const absentPct = total > 0 ? 100 - presentPct : 0;

    return { total, presentes, ausentes, presentPct, absentPct };
  }, [allAttendance, overviewOfferFilter]);

  // ============================================================================
  // GERENCIAMENTO DE AVALIAÇÕES (CRIAR / EDITAR / EXCLUIR)
  // ============================================================================
  function openCreateEvalModal() {
    setEditingEval(null);
    setEvalForm({
      titulo: '',
      data_avaliacao: getTodayIsoDate(),
      nota_maxima: '10',
      peso: '1',
    });
    setFeedback(null);
    setEvalModalOpen(true);
  }

  function openEditEvalModal(ev: Avaliacao) {
    setEditingEval(ev);
    setEvalForm({
      titulo: ev.titulo,
      data_avaliacao: ev.data_avaliacao || getTodayIsoDate(),
      nota_maxima: formatGradeForInput(Number(ev.nota_maxima)),
      peso: formatGradeForInput(Number(ev.peso)),
    });
    setFeedback(null);
    setEvalModalOpen(true);
  }

  async function handleSaveEvaluation(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !currentOffer) return;

    setFeedback(null);
    const title = evalForm.titulo.trim();
    if (title.length < 2) {
      setFeedback({ type: 'error', text: 'Informe um nome válido para a avaliação.' });
      return;
    }

    if (!evalForm.data_avaliacao) {
      setFeedback({ type: 'error', text: 'Informe a data da avaliação.' });
      return;
    }

    const parsedMax = parseDecimalInput(evalForm.nota_maxima, {
      allowZero: false,
      fieldLabel: 'A nota máxima',
    });
    if (!parsedMax.valid || parsedMax.value === null) {
      setFeedback({
        type: 'error',
        text: parsedMax.error || 'Nota máxima inválida.',
      });
      return;
    }

    const parsedWeight = parseDecimalInput(evalForm.peso, {
      allowZero: false,
      fieldLabel: 'O peso da avaliação',
    });
    if (!parsedWeight.valid || parsedWeight.value === null) {
      setFeedback({
        type: 'error',
        text: parsedWeight.error || 'Peso inválido.',
      });
      return;
    }

    if (parsedMax.value > 999.99) {
      setFeedback({
        type: 'error',
        text: 'A nota máxima não pode ultrapassar 999,99.',
      });
      return;
    }

    if (parsedWeight.value > 999.99) {
      setFeedback({
        type: 'error',
        text: 'O peso da avaliação não pode ultrapassar 999,99.',
      });
      return;
    }

    if (editingEval) {
      const highestSaved = allGrades
        .filter((g) => g.avaliacao_id === editingEval.id)
        .reduce((max, g) => Math.max(max, Number(g.valor)), -1);

      if (highestSaved >= 0 && Math.round(parsedMax.value * 100) < Math.round(highestSaved * 100)) {
        setFeedback({
          type: 'error',
          text: `Não é possível reduzir a nota máxima para ${formatDecimalPtBr(parsedMax.value)} pois já existe nota lançada de ${formatDecimalPtBr(highestSaved)}.`,
        });
        return;
      }
    }

    setSavingEval(true);
    try {
      if (editingEval) {
        const { data, error } = await supabase
          .from('avaliacoes')
          .update({
            titulo: title,
            data_avaliacao: evalForm.data_avaliacao,
            nota_maxima: parsedMax.value,
            peso: parsedWeight.value,
          })
          .eq('id', editingEval.id)
          .select()
          .single();

        if (error) {
          setFeedback({ type: 'error', text: error.message });
          return;
        }

        if (data) {
          const updated = data as Avaliacao;
          setAllEvaluations((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        }
        setEvalModalOpen(false);
        setFeedback({ type: 'success', text: 'Avaliação atualizada com sucesso.' });
      } else {
        const { data, error } = await supabase
          .from('avaliacoes')
          .insert({
            turma_disciplina_id: currentOffer.id,
            titulo: title,
            data_avaliacao: evalForm.data_avaliacao,
            nota_maxima: parsedMax.value,
            peso: parsedWeight.value,
          })
          .select()
          .single();

        if (error) {
          setFeedback({ type: 'error', text: error.message });
          return;
        }

        if (data) {
          const created = data as Avaliacao;
          setAllEvaluations((prev) => [...prev, created]);
          setSelectedEvalId(created.id);
        }
        setEvalModalOpen(false);
        setFeedback({ type: 'success', text: 'Avaliação cadastrada com sucesso.' });
      }
    } finally {
      setSavingEval(false);
    }
  }

  async function handleConfirmDeleteEvaluation() {
    if (!supabase || !evalToDelete) return;
    setDeletingEval(true);
    setFeedback(null);
    try {
      const { error } = await supabase.from('avaliacoes').delete().eq('id', evalToDelete.id);
      if (error) {
        setFeedback({ type: 'error', text: error.message });
        return;
      }

      const deletedId = evalToDelete.id;
      setAllEvaluations((prev) => prev.filter((ev) => ev.id !== deletedId));
      setAllGrades((prev) => prev.filter((g) => g.avaliacao_id !== deletedId));
      setEvalToDelete(null);
      setFeedback({ type: 'success', text: 'Avaliação excluída com sucesso.' });
    } finally {
      setDeletingEval(false);
    }
  }

  // ============================================================================
  // LANÇAMENTO DE NOTAS (DECIMAIS COM VÍRGULA/PONTO, SEM ARREDONDAMENTO, 0 vs PENDENTE)
  // ============================================================================
  const currentMaxGrade = Number(selectedEvaluation?.nota_maxima ?? 10);

  const filteredGradeStudents = useMemo(() => {
    const q = gradeSearch.trim().toLowerCase();
    if (!q) return currentStudents;
    return currentStudents.filter(
      (s) =>
        s.ra.toLowerCase().includes(q) ||
        (s.perfil?.nome_completo || '').toLowerCase().includes(q)
    );
  }, [currentStudents, gradeSearch]);

  const gradeSummary = useMemo(() => {
    let launched = 0;
    let sum = 0;
    let invalidCount = 0;

    for (const s of currentStudents) {
      const saved = savedGradesMap[s.id];
      if (saved !== undefined && saved !== null) {
        launched += 1;
        sum += saved;
      }
      const raw = gradeInputs[s.id] ?? '';
      const check = validateGradeInput(raw, currentMaxGrade);
      if (!check.valid) invalidCount += 1;
    }

    return {
      total: currentStudents.length,
      launched,
      pending: Math.max(0, currentStudents.length - launched),
      average: launched > 0 ? sum / launched : null,
      invalidCount,
    };
  }, [currentStudents, savedGradesMap, gradeInputs, currentMaxGrade]);

  async function handleSaveGrades(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !selectedEvaluation || !professor) return;

    setFeedback(null);

    const rowsToUpsert: Array<{
      avaliacao_id: string;
      aluno_id: string;
      valor: number;
      lancado_por: string;
    }> = [];

    const validationErrors: string[] = [];

    for (const s of currentStudents) {
      const raw = gradeInputs[s.id] ?? '';
      const result = validateGradeInput(raw, currentMaxGrade);

      if (!result.valid) {
        validationErrors.push(`${s.perfil?.nome_completo || s.ra}: ${result.error}`);
        continue;
      }

      if (!result.empty && result.value !== null) {
        rowsToUpsert.push({
          avaliacao_id: selectedEvaluation.id,
          aluno_id: s.id,
          valor: result.value,
          lancado_por: professor.id,
        });
      }
    }

    if (validationErrors.length > 0) {
      setFeedback({
        type: 'error',
        text: validationErrors[0],
      });
      return;
    }

    if (rowsToUpsert.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Informe ao menos uma nota válida antes de salvar.',
      });
      return;
    }

    setSavingGrades(true);
    try {
      const { data, error } = await supabase
        .from('notas')
        .upsert(rowsToUpsert, { onConflict: 'avaliacao_id,aluno_id' })
        .select('id, avaliacao_id, aluno_id, valor, observacao');

      if (error) {
        setFeedback({
          type: 'error',
          text: error.message || 'Erro ao salvar as notas no banco de dados.',
        });
        return;
      }

      if (data) {
        const savedRows = data as Nota[];
        setAllGrades((prev) => {
          const map = new Map<string, Nota>();
          for (const g of prev) map.set(`${g.avaliacao_id}::${g.aluno_id}`, g);
          for (const g of savedRows) map.set(`${g.avaliacao_id}::${g.aluno_id}`, g);
          return Array.from(map.values());
        });
      }

      setFeedback({
        type: 'success',
        text: `${rowsToUpsert.length} nota(s) salva(s) com sucesso para "${selectedEvaluation.titulo}".`,
      });
    } finally {
      setSavingGrades(false);
    }
  }

  async function handleClearSavedGrade(alunoId: string) {
    if (!supabase || !selectedEvaluation) return;
    setFeedback(null);

    const { error } = await supabase
      .from('notas')
      .delete()
      .eq('avaliacao_id', selectedEvaluation.id)
      .eq('aluno_id', alunoId);

    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }

    setAllGrades((prev) =>
      prev.filter((g) => !(g.avaliacao_id === selectedEvaluation.id && g.aluno_id === alunoId))
    );
    setGradeInputs((prev) => ({ ...prev, [alunoId]: '' }));
    setFeedback({ type: 'success', text: 'Lançamento removido; situação retornada para Pendente.' });
  }

  // ============================================================================
  // REGISTRO DE FREQUÊNCIA
  // ============================================================================
  const filteredAttendanceStudents = useMemo(() => {
    const q = attendanceSearch.trim().toLowerCase();
    if (!q) return currentStudents;
    return currentStudents.filter(
      (s) =>
        s.ra.toLowerCase().includes(q) ||
        (s.perfil?.nome_completo || '').toLowerCase().includes(q)
    );
  }, [currentStudents, attendanceSearch]);

  const studentOverallAttendanceMap = useMemo(() => {
    const stats: Record<string, { present: number; total: number }> = {};
    for (const f of currentAttendanceForOffer) {
      if (!stats[f.aluno_id]) stats[f.aluno_id] = { present: 0, total: 0 };
      stats[f.aluno_id].total += 1;
      if (f.presente) stats[f.aluno_id].present += 1;
    }
    return stats;
  }, [currentAttendanceForOffer]);

  const dayAttendanceSummary = useMemo(() => {
    const total = currentStudents.length;
    const present = currentStudents.filter((s) => attendanceMap[s.id] ?? true).length;
    const absent = total - present;
    const pct = total > 0 ? (present / total) * 100 : 0;
    return { total, present, absent, pct };
  }, [currentStudents, attendanceMap]);

  const attendanceHistory = useMemo(() => {
    const byDate = new Map<string, { date: string; present: number; absent: number; total: number }>();
    for (const f of currentAttendanceForOffer) {
      const existing = byDate.get(f.data_aula) ?? {
        date: f.data_aula,
        present: 0,
        absent: 0,
        total: 0,
      };
      existing.total += 1;
      if (f.presente) existing.present += 1;
      else existing.absent += 1;
      byDate.set(f.data_aula, existing);
    }
    return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [currentAttendanceForOffer]);

  function handleMarkAllPresent() {
    const next: Record<string, boolean> = {};
    currentStudents.forEach((s) => {
      next[s.id] = true;
    });
    setAttendanceMap(next);
  }

  async function handleSaveAttendance(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !currentOffer || !professor || currentStudents.length === 0) return;

    if (!attendanceDate) {
      setFeedback({ type: 'error', text: 'Selecione a data da aula.' });
      return;
    }

    setSavingAttendance(true);
    setFeedback(null);

    try {
      const rows = currentStudents.map((s) => ({
        turma_disciplina_id: currentOffer.id,
        aluno_id: s.id,
        data_aula: attendanceDate,
        presente: attendanceMap[s.id] ?? true,
        registrado_por: professor.id,
      }));

      const { data, error } = await supabase
        .from('frequencias')
        .upsert(rows, { onConflict: 'turma_disciplina_id,aluno_id,data_aula' })
        .select('*');

      if (error) {
        setFeedback({
          type: 'error',
          text: error.message || 'Erro ao salvar frequência.',
        });
        return;
      }

      if (data) {
        const savedRows = data as Frequencia[];
        setAllAttendance((prev) => {
          const filtered = prev.filter(
            (f) => !(f.turma_disciplina_id === currentOffer.id && f.data_aula === attendanceDate)
          );
          return [...savedRows, ...filtered];
        });
      }

      setFeedback({
        type: 'success',
        text: `Chamada de ${formatDatePtBr(attendanceDate)} registrada com sucesso (${dayAttendanceSummary.present} presentes, ${dayAttendanceSummary.absent} ausentes).`,
      });
    } finally {
      setSavingAttendance(false);
    }
  }

  // ============================================================================
  // MEU PERFIL
  // ============================================================================
  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !profile) return;
    if (profileName.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Informe o nome completo com pelo menos 2 caracteres.' });
      return;
    }

    setSavingProfile(true);
    setFeedback(null);
    try {
      const { error } = await supabase
        .from('perfis')
        .update({
          nome_completo: profileName.trim(),
          telefone: profilePhone.trim() || null,
        })
        .eq('id', profile.id);

      if (error) {
        setFeedback({ type: 'error', text: error.message });
        return;
      }

      await refreshProfile();
      setFeedback({ type: 'success', text: 'Dados cadastrais atualizados com sucesso.' });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePassword(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (newPassword.length < 8) {
      setFeedback({ type: 'error', text: 'A nova senha deve ter no mínimo 8 caracteres.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', text: 'A confirmação da senha não confere.' });
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await updatePassword(newPassword);
      if (error) {
        setFeedback({ type: 'error', text: error });
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'success', text: 'Senha alterada com sucesso.' });
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    navigate('/portal-academico', { replace: true });
  }

  function handleSelectSection(next: ProfessorSection) {
    setSection(next);
    setSidebarOpen(false);
    setEvalModalOpen(false);
    setFeedback(null);
  }

  function jumpToSectionWithOffer(offerId: string, target: ProfessorSection) {
    setSelectedOfferId(offerId);
    setSection(target);
    setEvalModalOpen(false);
    setFeedback(null);
  }

  const currentSectionTitle = NAV_ITEMS.find((i) => i.key === section)?.label || 'Área do professor';
  const showOfferSelector =
    offers.length > 0 &&
    (section === 'evaluations' || section === 'grades' || section === 'attendance');

  const donutRadius = 52;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const presentStrokeDash = (overviewAttendanceStats.presentPct / 100) * donutCircumference;

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#17253B] flex">
      <SeoHead
        title="Área do Professor"
        description="Portal acadêmico docente da UNES Universidade."
      />

      {/* Backdrop mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#101C39]/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Menu lateral */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#101C39] text-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <Link to="/professor" aria-label="UNES Área do Professor">
            <UnesLogo variant="light" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Menu do professor">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectSection(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#233B78] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-2 mt-2 border-t border-white/10">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors text-left"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="truncate">Sair</span>
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-white truncate">
              {profile?.nome_completo || 'Professor'}
            </p>
            <p className="text-slate-400 truncate">
              {professor
                ? `${professor.titulacao} · ${professor.registro_docente}`
                : 'Portal Docente UNES'}
            </p>
          </div>
          <Link
            to="/"
            className="block w-full text-center py-2 px-2.5 rounded border border-white/20 text-xs text-slate-200 hover:bg-white/10 transition-colors"
          >
            Site institucional
          </Link>
        </div>
      </aside>

      {/* Área principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menu lateral"
              className="lg:hidden p-2 rounded-md text-[#17253B] hover:bg-[#F4F6FA]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-[#17253B] truncate">
                {currentSectionTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline text-xs text-[#647084]">
              Portal Docente · UNES Universidade
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {loadError && (
            <div className="bg-red-50 border border-red-200 rounded-md px-4 py-3 text-xs sm:text-sm font-medium text-red-900 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{loadError}</span>
            </div>
          )}

          {feedback && (
            <div
              className={`rounded-md px-4 py-3 text-xs sm:text-sm font-medium flex items-start justify-between gap-3 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Fechar aviso"
                className="opacity-70 hover:opacity-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Seletor contextual de turma e disciplina para seções operacionais */}
          {showOfferSelector && currentOffer && (
            <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#17253B]">
                <BookOpen className="w-4 h-4 text-[#233B78] shrink-0" />
                <span>Turma e disciplina:</span>
              </div>
              <div className="flex-1 min-w-[260px] flex flex-wrap items-center gap-3">
                <select
                  aria-label="Selecionar turma e disciplina"
                  value={currentOffer.id}
                  onChange={(e) => {
                    setSelectedOfferId(e.target.value);
                    setEvalModalOpen(false);
                    setFeedback(null);
                  }}
                  className="flex-1 min-w-[240px] border border-slate-300 rounded-md px-3 py-2 text-sm bg-white text-[#17253B] focus:outline-none focus:ring-2 focus:ring-[#233B78]/25 focus:border-[#233B78]"
                >
                  {offers.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.turma?.codigo} — {o.disciplina?.nome} ({o.turma?.turno} ·{' '}
                      {o.turma?.semestre_letivo})
                    </option>
                  ))}
                </select>
                <span className="text-xs text-[#647084] tabular-nums whitespace-nowrap">
                  {currentStudents.length} aluno(s) ativo(s)
                </span>
              </div>
            </section>
          )}

          {loading ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse"
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-72 bg-white border border-slate-200 rounded-lg animate-pulse" />
                <div className="h-72 bg-white border border-slate-200 rounded-lg animate-pulse" />
              </div>
            </div>
          ) : section !== 'profile' && !professor ? (
            <section className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
              <h2 className="text-base font-bold text-[#17253B]">
                Cadastro docente pendente de vinculação
              </h2>
              <p className="text-sm text-[#647084] max-w-lg mx-auto">
                Sua conta já está autenticada, porém ainda não há registro na tabela de professores
                associado pela administração acadêmica.
              </p>
            </section>
          ) : section !== 'profile' && offers.length === 0 ? (
            <section className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
              <h2 className="text-base font-bold text-[#17253B]">
                Nenhuma turma vinculada até o momento
              </h2>
              <p className="text-sm text-[#647084] max-w-lg mx-auto">
                Assim que a secretaria acadêmica alocar suas disciplinas, você poderá acompanhar
                indicadores, gerenciar avaliações, lançar notas e registrar chamadas nesta área.
              </p>
            </section>
          ) : (
            <>
              {/* =================================================================
               * 1. VISÃO GERAL (DASHBOARD DO PROFESSOR)
               * ===============================================================*/}
              {section === 'overview' && (
                <div className="space-y-6">
                  {/* Saudação institucional */}
                  <section className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-[#52739E]">
                        Docente · Registro {professor?.registro_docente}
                      </p>
                      <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[#17253B]">
                        {profile?.nome_completo || 'Professor'}
                      </h2>
                      <p className="mt-1 text-sm text-[#647084]">
                        {professor?.titulacao} · {professor?.area_atuacao}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleSelectSection('grades')}
                        className="px-4 py-2 rounded-md bg-[#17274F] hover:bg-[#233B78] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                      >
                        Lançar notas
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectSection('attendance')}
                        className="px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-[#F4F6FA] text-[#17253B] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                      >
                        Registrar chamada
                      </button>
                    </div>
                  </section>

                  {/* 5 Indicadores reais do Supabase */}
                  <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {[
                      {
                        label: 'Turmas vinculadas',
                        value: dashboardMetrics.turmasCount,
                        icon: BookOpen,
                      },
                      {
                        label: 'Total de alunos',
                        value: dashboardMetrics.totalAlunos,
                        icon: Users,
                      },
                      {
                        label: 'Disciplinas ministradas',
                        value: dashboardMetrics.disciplinasCount,
                        icon: ClipboardList,
                      },
                      {
                        label: 'Avaliações cadastradas',
                        value: dashboardMetrics.avaliacoesCount,
                        icon: FileSpreadsheet,
                      },
                      {
                        label: 'Notas pendentes',
                        value: dashboardMetrics.notasPendentes,
                        icon: AlertCircle,
                      },
                    ].map((kpi) => {
                      const Icon = kpi.icon;
                      return (
                        <div
                          key={kpi.label}
                          className="bg-white border border-slate-200 rounded-lg p-5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#647084] truncate">
                              {kpi.label}
                            </p>
                            <p className="mt-1.5 text-2xl font-bold text-[#17253B] tabular-nums">
                              {kpi.value}
                            </p>
                          </div>
                          <div className="w-10 h-10 rounded-md bg-[#F4F6FA] flex items-center justify-center text-[#233B78] shrink-0">
                            <Icon className="w-5 h-5" />
                          </div>
                        </div>
                      );
                    })}
                  </section>

                  {/* Filtro opcional dos gráficos por disciplina/turma */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-[#17253B]">
                      Indicadores acadêmicos das suas turmas
                    </h3>
                    <select
                      aria-label="Filtrar gráficos por turma e disciplina"
                      value={overviewOfferFilter}
                      onChange={(e) => setOverviewOfferFilter(e.target.value)}
                      className="border border-slate-300 rounded-md px-3 py-1.5 text-xs sm:text-sm bg-white text-[#17253B]"
                    >
                      <option value="all">Todas as turmas e disciplinas</option>
                      {offers.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.turma?.codigo} — {o.disciplina?.nome}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Gráficos reais */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Gráfico 1: Desempenho médio dos alunos por avaliação */}
                    <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                      <div>
                        <h3 className="text-base font-bold text-[#17253B]">
                          Desempenho médio dos alunos por avaliação
                        </h3>
                        <p className="text-xs text-[#647084] mt-0.5">
                          Média calculada sobre as notas lançadas e aproveitamento em relação à nota máxima
                        </p>
                      </div>

                      {overviewEvalStats.length === 0 ? (
                        <div className="h-56 flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-md px-4 text-center space-y-2">
                          <p className="text-xs text-[#647084]">
                            Nenhuma avaliação cadastrada para o filtro selecionado.
                          </p>
                          <button
                            type="button"
                            onClick={() => handleSelectSection('evaluations')}
                            className="text-xs font-semibold text-[#233B78] hover:underline"
                          >
                            Cadastrar avaliação
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4 pt-1 max-h-80 overflow-y-auto pr-1">
                          {overviewEvalStats.map((item) => (
                            <div key={item.id} className="space-y-1.5">
                              <div className="flex items-baseline justify-between gap-3 text-xs">
                                <div className="min-w-0">
                                  <span className="font-semibold text-[#17253B] truncate block">
                                    {item.titulo}
                                  </span>
                                  <span className="text-[#647084]">
                                    {item.turmaCodigo} · {item.disciplinaNome} · {item.count}{' '}
                                    lançamento(s)
                                  </span>
                                </div>
                                <span className="font-semibold text-[#233B78] tabular-nums shrink-0">
                                  {item.avg !== null
                                    ? `${formatDecimalPtBr(item.avg, 2)} / ${formatDecimalPtBr(item.notaMaxima)} (${formatDecimalPtBr(item.pct, 1)}%)`
                                    : 'Sem notas'}
                                </span>
                              </div>
                              <div className="w-full h-2.5 bg-[#F4F6FA] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#233B78] rounded-full transition-all duration-300"
                                  style={{ width: `${item.avg !== null ? Math.max(4, item.pct) : 0}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* Gráfico 2: Percentual de presença e ausência */}
                    <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                      <div>
                        <h3 className="text-base font-bold text-[#17253B]">
                          Percentual de presença e ausência
                        </h3>
                        <p className="text-xs text-[#647084] mt-0.5">
                          Consolidado das chamadas registradas no período letivo
                        </p>
                      </div>

                      {overviewAttendanceStats.total === 0 ? (
                        <div className="h-56 flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-md px-4 text-center space-y-2">
                          <p className="text-xs text-[#647084]">
                            Nenhum registro de frequência lançado até o momento.
                          </p>
                          <button
                            type="button"
                            onClick={() => handleSelectSection('attendance')}
                            className="text-xs font-semibold text-[#233B78] hover:underline"
                          >
                            Registrar primeira chamada
                          </button>
                        </div>
                      ) : (
                        <div className="pt-2 flex flex-col sm:flex-row items-center gap-6">
                          <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
                            <svg
                              viewBox="0 0 128 128"
                              className="w-full h-full -rotate-90"
                              aria-label="Gráfico de presença e ausência"
                            >
                              <circle
                                cx="64"
                                cy="64"
                                r={donutRadius}
                                fill="none"
                                stroke="#E2E8F0"
                                strokeWidth="14"
                              />
                              <circle
                                cx="64"
                                cy="64"
                                r={donutRadius}
                                fill="none"
                                stroke="#DC2626"
                                strokeWidth="14"
                                strokeDasharray={`${donutCircumference} ${donutCircumference}`}
                              />
                              <circle
                                cx="64"
                                cy="64"
                                r={donutRadius}
                                fill="none"
                                stroke="#16A34A"
                                strokeWidth="14"
                                strokeDasharray={`${presentStrokeDash} ${donutCircumference}`}
                                strokeLinecap="butt"
                              />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                              <span className="text-xl font-bold text-[#17253B] tabular-nums">
                                {formatDecimalPtBr(overviewAttendanceStats.presentPct, 1)}%
                              </span>
                              <span className="text-[11px] font-medium text-[#647084]">
                                Presença
                              </span>
                            </div>
                          </div>

                          <div className="flex-1 w-full space-y-4">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-xs font-medium">
                                <span className="text-[#17253B] flex items-center gap-2">
                                  <span className="w-2.5 h-2.5 rounded-xs bg-[#16A34A] inline-block" />
                                  Presenças
                                </span>
                                <span className="tabular-nums font-semibold text-[#17253B]">
                                  {overviewAttendanceStats.presentes} (
                                  {formatDecimalPtBr(overviewAttendanceStats.presentPct, 1)}%)
                                </span>
                              </div>
                              <div className="w-full h-2 bg-[#F4F6FA] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#16A34A] rounded-full"
                                  style={{ width: `${overviewAttendanceStats.presentPct}%` }}
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-xs font-medium">
                                <span className="text-[#17253B] flex items-center gap-2">
                                  <span className="w-2.5 h-2.5 rounded-xs bg-[#DC2626] inline-block" />
                                  Ausências
                                </span>
                                <span className="tabular-nums font-semibold text-[#17253B]">
                                  {overviewAttendanceStats.ausentes} (
                                  {formatDecimalPtBr(overviewAttendanceStats.absentPct, 1)}%)
                                </span>
                              </div>
                              <div className="w-full h-2 bg-[#F4F6FA] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#DC2626] rounded-full"
                                  style={{ width: `${overviewAttendanceStats.absentPct}%` }}
                                />
                              </div>
                            </div>

                            <p className="text-xs text-[#647084] tabular-nums pt-1 border-t border-slate-100">
                              Total de registros contabilizados: {overviewAttendanceStats.total}
                            </p>
                          </div>
                        </div>
                      )}
                    </section>
                  </div>
                </div>
              )}

              {/* =================================================================
               * 2. MINHAS TURMAS
               * ===============================================================*/}
              {section === 'classes' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {offers.map((offer) => {
                      const roster = studentsByTurma[offer.turma_id] ?? [];
                      const offerEvals = allEvaluations.filter(
                        (ev) => ev.turma_disciplina_id === offer.id
                      );
                      const offerFreq = allAttendance.filter(
                        (f) => f.turma_disciplina_id === offer.id
                      );
                      const freqPct =
                        offerFreq.length > 0
                          ? (offerFreq.filter((f) => f.presente).length / offerFreq.length) * 100
                          : null;
                      const isExpanded = expandedClassId === offer.id;

                      return (
                        <article
                          key={offer.id}
                          className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 flex flex-col justify-between"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 text-xs text-[#52739E] font-medium">
                              <span className="font-mono">
                                {offer.turma?.codigo} · {offer.disciplina?.codigo}
                              </span>
                              <span>
                                {offer.turma?.semestre_letivo} · {offer.turma?.turno}
                              </span>
                            </div>
                            <h2 className="text-lg font-bold text-[#17253B]">
                              {offer.disciplina?.nome}
                            </h2>
                            <p className="text-xs text-[#647084]">
                              {offer.turma?.nome}
                              {offer.turma?.curso?.nome ? ` · ${offer.turma.curso.nome}` : ''}
                            </p>
                            <div className="pt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#647084] tabular-nums">
                              <span>Carga horária: {offer.disciplina?.carga_horaria ?? 0}h</span>
                              <span>Sala: {offer.sala || 'A definir'}</span>
                              <span>Horário: {offer.horario || 'A confirmar'}</span>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-100 space-y-4">
                            <div className="grid grid-cols-3 gap-2 text-center bg-[#F4F6FA] rounded-md py-2.5 px-3">
                              <div>
                                <p className="text-[11px] text-[#647084]">Alunos</p>
                                <p className="text-sm font-bold text-[#17253B] tabular-nums">
                                  {roster.length}
                                </p>
                              </div>
                              <div>
                                <p className="text-[11px] text-[#647084]">Avaliações</p>
                                <p className="text-sm font-bold text-[#17253B] tabular-nums">
                                  {offerEvals.length}
                                </p>
                              </div>
                              <div>
                                <p className="text-[11px] text-[#647084]">Frequência</p>
                                <p className="text-sm font-bold text-[#17253B] tabular-nums">
                                  {freqPct !== null ? `${formatDecimalPtBr(freqPct, 1)}%` : '—'}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => jumpToSectionWithOffer(offer.id, 'grades')}
                                className="px-3 py-1.5 rounded bg-[#17274F] hover:bg-[#233B78] text-white text-xs font-semibold transition-colors"
                              >
                                Lançar notas
                              </button>
                              <button
                                type="button"
                                onClick={() => jumpToSectionWithOffer(offer.id, 'attendance')}
                                className="px-3 py-1.5 rounded bg-[#233B78] hover:bg-[#17274F] text-white text-xs font-semibold transition-colors"
                              >
                                Chamada
                              </button>
                              <button
                                type="button"
                                onClick={() => jumpToSectionWithOffer(offer.id, 'evaluations')}
                                className="px-3 py-1.5 rounded border border-slate-300 hover:bg-[#F4F6FA] text-[#17253B] text-xs font-medium transition-colors"
                              >
                                Avaliações
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedClassId(isExpanded ? null : offer.id)
                                }
                                className="ml-auto text-xs font-semibold text-[#233B78] hover:underline"
                              >
                                {isExpanded ? 'Ocultar alunos' : 'Ver alunos'}
                              </button>
                            </div>

                            {isExpanded && (
                              <div className="pt-2 border-t border-slate-100">
                                {roster.length === 0 ? (
                                  <p className="text-xs text-[#647084]">
                                    Nenhum aluno com matrícula ativa nesta turma.
                                  </p>
                                ) : (
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                      <thead className="text-[#647084] border-b border-slate-200">
                                        <tr>
                                          <th className="py-2 pr-3 font-semibold">RA</th>
                                          <th className="py-2 pr-3 font-semibold">Nome</th>
                                          <th className="py-2 font-semibold">E-mail</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {roster.map((st) => (
                                          <tr key={st.id}>
                                            <td className="py-2 pr-3 font-mono text-[#233B78] tabular-nums whitespace-nowrap">
                                              {st.ra}
                                            </td>
                                            <td className="py-2 pr-3 font-medium text-[#17253B]">
                                              {st.perfil?.nome_completo || '—'}
                                            </td>
                                            <td className="py-2 text-[#647084]">
                                              {st.perfil?.email || '—'}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* =================================================================
               * 3. GERENCIAMENTO DE AVALIAÇÕES
               * ===============================================================*/}
              {section === 'evaluations' && currentOffer && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-[#647084]">
                      Cadastre, edite ou remova avaliações da disciplina{' '}
                      <strong className="text-[#17253B]">{currentOffer.disciplina?.nome}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={openCreateEvalModal}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#17274F] hover:bg-[#233B78] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      Nova avaliação
                    </button>
                  </div>

                  {evalModalOpen && (
                    <form
                      noValidate
                      onSubmit={handleSaveEvaluation}
                      className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-[#17253B]">
                          {editingEval ? 'Editar avaliação' : 'Cadastrar nova avaliação'}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setEvalModalOpen(false)}
                          className="text-[#647084] hover:text-[#17253B]"
                          aria-label="Fechar formulário"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="eval-title"
                            className="block text-xs font-semibold text-[#17253B] mb-1.5"
                          >
                            Nome da avaliação
                          </label>
                          <input
                            id="eval-title"
                            type="text"
                            required
                            placeholder="Ex.: Prova Bimestral 1"
                            value={evalForm.titulo}
                            onChange={(e) =>
                              setEvalForm((prev) => ({ ...prev, titulo: e.target.value }))
                            }
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="eval-date"
                            className="block text-xs font-semibold text-[#17253B] mb-1.5"
                          >
                            Data da avaliação
                          </label>
                          <input
                            id="eval-date"
                            type="date"
                            required
                            value={evalForm.data_avaliacao}
                            onChange={(e) =>
                              setEvalForm((prev) => ({ ...prev, data_avaliacao: e.target.value }))
                            }
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm tabular-nums"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="eval-max"
                              className="block text-xs font-semibold text-[#17253B] mb-1.5"
                            >
                              Nota máxima
                            </label>
                            <input
                              id="eval-max"
                              type="text"
                              inputMode="decimal"
                              step="0.01"
                              placeholder="Ex.: 20,00"
                              value={evalForm.nota_maxima}
                              onChange={(e) =>
                                setEvalForm((prev) => ({ ...prev, nota_maxima: e.target.value }))
                              }
                              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm tabular-nums"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="eval-weight"
                              className="block text-xs font-semibold text-[#17253B] mb-1.5"
                            >
                              Peso
                            </label>
                            <input
                              id="eval-weight"
                              type="text"
                              inputMode="decimal"
                              step="0.01"
                              placeholder="Ex.: 1,00"
                              value={evalForm.peso}
                              onChange={(e) =>
                                setEvalForm((prev) => ({ ...prev, peso: e.target.value }))
                              }
                              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm tabular-nums"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="submit"
                          disabled={savingEval}
                          className="px-4 py-2 rounded-md bg-[#17274F] hover:bg-[#233B78] text-white text-sm font-semibold disabled:opacity-60"
                        >
                          {savingEval
                            ? 'Salvando...'
                            : editingEval
                              ? 'Salvar alterações'
                              : 'Cadastrar avaliação'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEvalModalOpen(false)}
                          className="px-4 py-2 rounded-md border border-slate-300 text-sm text-[#17253B] hover:bg-[#F4F6FA]"
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Avaliação</th>
                            <th className="px-4 py-3 font-semibold">Data</th>
                            <th className="px-4 py-3 font-semibold text-right">Nota máxima</th>
                            <th className="px-4 py-3 font-semibold text-right">Peso</th>
                            <th className="px-4 py-3 font-semibold text-right">Lançamentos</th>
                            <th className="px-4 py-3 font-semibold text-right">Média</th>
                            <th className="px-4 py-3 font-semibold text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {currentEvaluations.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="px-4 py-8 text-center text-[#647084]">
                                Nenhuma avaliação cadastrada para esta turma e disciplina.
                              </td>
                            </tr>
                          ) : (
                            currentEvaluations.map((ev) => {
                              const evalGrades = allGrades.filter((g) => g.avaliacao_id === ev.id);
                              const avg =
                                evalGrades.length > 0
                                  ? evalGrades.reduce((acc, g) => acc + Number(g.valor), 0) /
                                    evalGrades.length
                                  : null;

                              return (
                                <tr key={ev.id} className="hover:bg-[#F4F6FA]/60">
                                  <td className="px-4 py-3 font-semibold text-[#17253B]">
                                    {ev.titulo}
                                  </td>
                                  <td className="px-4 py-3 text-[#647084] tabular-nums whitespace-nowrap">
                                    {formatDatePtBr(ev.data_avaliacao)}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-[#17253B]">
                                    {formatDecimalPtBr(Number(ev.nota_maxima), 2)}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-[#647084]">
                                    {formatDecimalPtBr(Number(ev.peso), 2)}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-[#647084]">
                                    {evalGrades.length} / {currentStudents.length}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#233B78]">
                                    {avg !== null ? formatDecimalPtBr(avg, 2) : '—'}
                                  </td>
                                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedEvalId(ev.id);
                                        handleSelectSection('grades');
                                      }}
                                      className="text-xs font-semibold text-[#233B78] hover:underline"
                                    >
                                      Notas
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openEditEvalModal(ev)}
                                      className="inline-flex items-center gap-1 text-xs font-medium text-[#17253B] hover:underline"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                      Editar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEvalToDelete(ev)}
                                      className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      Excluir
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* =================================================================
               * 4. LANÇAMENTO DE NOTAS
               * ===============================================================*/}
              {section === 'grades' && currentOffer && (
                <div className="space-y-5">
                  {currentEvaluations.length === 0 ? (
                    <section className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-3">
                      <h2 className="text-base font-bold text-[#17253B]">
                        Nenhuma avaliação disponível para lançamento
                      </h2>
                      <p className="text-sm text-[#647084] max-w-md mx-auto">
                        Cadastre uma avaliação para {currentOffer.disciplina?.nome} antes de
                        registrar as notas dos alunos.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectSection('evaluations');
                          openCreateEvalModal();
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#17274F] hover:bg-[#233B78] text-white text-xs sm:text-sm font-semibold"
                      >
                        <Plus className="w-4 h-4" />
                        Criar avaliação
                      </button>
                    </section>
                  ) : (
                    <>
                      {/* Barra de seleção da avaliação e pesquisa */}
                      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="grade-eval-select"
                              className="block text-xs font-semibold text-[#17253B] mb-1.5"
                            >
                              Avaliação selecionada
                            </label>
                            <select
                              id="grade-eval-select"
                              value={selectedEvalId}
                              onChange={(e) => {
                                setSelectedEvalId(e.target.value);
                                setFeedback(null);
                              }}
                              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white font-medium text-[#17253B]"
                            >
                              {currentEvaluations.map((ev) => (
                                <option key={ev.id} value={ev.id}>
                                  {ev.titulo} · {formatDatePtBr(ev.data_avaliacao)} · Máx.{' '}
                                  {formatDecimalPtBr(Number(ev.nota_maxima), 2)} · Peso{' '}
                                  {formatDecimalPtBr(Number(ev.peso), 2)}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor="grade-search"
                              className="block text-xs font-semibold text-[#17253B] mb-1.5"
                            >
                              Pesquisar aluno
                            </label>
                            <div className="relative">
                              <Search className="w-4 h-4 text-[#647084] absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                id="grade-search"
                                type="text"
                                placeholder="Buscar por nome completo ou RA..."
                                value={gradeSearch}
                                onChange={(e) => setGradeSearch(e.target.value)}
                                className="w-full border border-slate-300 rounded-md pl-9 pr-3 py-2 text-sm"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-[#647084]">
                          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 tabular-nums">
                            <span>
                              Alunos: <strong className="text-[#17253B]">{gradeSummary.total}</strong>
                            </span>
                            <span>
                              Lançadas:{' '}
                              <strong className="text-emerald-700">{gradeSummary.launched}</strong>
                            </span>
                            <span>
                              Pendentes:{' '}
                              <strong className="text-[#17253B]">{gradeSummary.pending}</strong>
                            </span>
                            <span>
                              Média atual:{' '}
                              <strong className="text-[#233B78]">
                                {gradeSummary.average !== null
                                  ? formatDecimalPtBr(gradeSummary.average, 2)
                                  : '—'}
                              </strong>
                            </span>
                          </div>
                          <span>
                            Aceita até 2 casas decimais com vírgula ou ponto (ex.: 16,93)
                          </span>
                        </div>
                      </section>

                      {/* Tabela de lançamento de notas */}
                      <form
                        noValidate
                        onSubmit={handleSaveGrades}
                        className="bg-white border border-slate-200 rounded-lg overflow-hidden"
                      >
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
                              <tr>
                                <th className="px-4 py-3 font-semibold">Registro acadêmico</th>
                                <th className="px-4 py-3 font-semibold">Nome completo</th>
                                <th className="px-4 py-3 font-semibold text-right">Nota</th>
                                <th className="px-4 py-3 font-semibold text-right">Nota máxima</th>
                                <th className="px-4 py-3 font-semibold">Situação do lançamento</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filteredGradeStudents.length === 0 ? (
                                <tr>
                                  <td colSpan={5} className="px-4 py-8 text-center text-[#647084]">
                                    {currentStudents.length === 0
                                      ? 'Nenhum aluno ativo matriculado nesta turma.'
                                      : 'Nenhum aluno encontrado para a pesquisa informada.'}
                                  </td>
                                </tr>
                              ) : (
                                filteredGradeStudents.map((s) => {
                                  const raw = gradeInputs[s.id] ?? '';
                                  const validation = validateGradeInput(raw, currentMaxGrade);
                                  const savedValue = savedGradesMap[s.id];
                                  const hasSaved = savedValue !== undefined && savedValue !== null;
                                  const hasChanged =
                                    validation.valid &&
                                    ((!hasSaved && !validation.empty) ||
                                      (hasSaved &&
                                        !validation.empty &&
                                        validation.value !== null &&
                                        Math.round(validation.value * 100) !==
                                          Math.round(savedValue * 100)) ||
                                      (hasSaved && validation.empty));

                                  return (
                                    <tr key={s.id} className="hover:bg-[#F4F6FA]/50">
                                      <td className="px-4 py-3 font-mono text-xs text-[#233B78] tabular-nums whitespace-nowrap">
                                        {s.ra}
                                      </td>
                                      <td className="px-4 py-3">
                                        <p className="font-medium text-[#17253B]">
                                          {s.perfil?.nome_completo || 'Aluno'}
                                        </p>
                                      </td>
                                      <td className="px-4 py-3 text-right whitespace-nowrap">
                                        <div className="inline-flex items-center gap-2">
                                          <input
                                            type="text"
                                            inputMode="decimal"
                                            step="0.01"
                                            aria-label={`Nota de ${s.perfil?.nome_completo || s.ra}`}
                                            placeholder="Não lançada"
                                            value={raw}
                                            onChange={(e) =>
                                              setGradeInputs((prev) => ({
                                                ...prev,
                                                [s.id]: e.target.value,
                                              }))
                                            }
                                            className={`w-28 border rounded-md px-2.5 py-1.5 text-sm text-right tabular-nums focus:outline-none focus:ring-2 ${
                                              !validation.valid
                                                ? 'border-red-500 bg-red-50 text-red-900 focus:ring-red-200'
                                                : 'border-slate-300 bg-white text-[#17253B] focus:border-[#233B78] focus:ring-[#233B78]/20'
                                            }`}
                                          />
                                          {hasSaved && (
                                            <button
                                              type="button"
                                              onClick={() => handleClearSavedGrade(s.id)}
                                              title="Remover lançamento e retornar para pendente"
                                              aria-label={`Limpar nota de ${s.perfil?.nome_completo || s.ra}`}
                                              className="text-xs text-[#647084] hover:text-red-600 p-1"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                      <td className="px-4 py-3 text-right tabular-nums text-[#647084]">
                                        {formatDecimalPtBr(currentMaxGrade, 2)}
                                      </td>
                                      <td className="px-4 py-3 text-xs">
                                        {!validation.valid ? (
                                          <span className="text-red-700 font-medium inline-flex items-center gap-1.5">
                                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                            {validation.error}
                                          </span>
                                        ) : hasChanged ? (
                                          <span className="text-amber-700 font-medium">
                                            {validation.empty && hasSaved
                                              ? 'Campo limpo (clique no ícone de lixeira para excluir ou digite uma nota)'
                                              : 'Alteração não salva'}
                                          </span>
                                        ) : hasSaved ? (
                                          <span className="text-emerald-700 font-semibold inline-flex items-center gap-1.5 tabular-nums">
                                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                            Lançada ({formatDecimalPtBr(savedValue, 2)})
                                          </span>
                                        ) : (
                                          <span className="text-[#647084]">Pendente</span>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>

                        {currentStudents.length > 0 && (
                          <div className="px-4 py-4 bg-[#F4F6FA] border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-[#647084]">
                              Nota <strong className="text-[#17253B]">0</strong> é registrada
                              explicitamente como nota zero; campos vazios permanecem pendentes.
                            </p>
                            <button
                              type="submit"
                              disabled={savingGrades || gradeSummary.invalidCount > 0}
                              className="px-5 py-2.5 rounded-md bg-[#17274F] hover:bg-[#233B78] text-white text-sm font-semibold transition-colors disabled:opacity-60"
                            >
                              {savingGrades ? 'Salvando notas...' : 'Salvar notas'}
                            </button>
                          </div>
                        )}
                      </form>
                    </>
                  )}
                </div>
              )}

              {/* =================================================================
               * 5. REGISTRO DE FREQUÊNCIA
               * ===============================================================*/}
              {section === 'attendance' && currentOffer && (
                <div className="space-y-6">
                  {/* Controles da chamada e contadores */}
                  <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div className="flex flex-wrap items-end gap-4">
                        <div>
                          <label
                            htmlFor="attendance-date"
                            className="block text-xs font-semibold text-[#17253B] mb-1.5"
                          >
                            Data da aula
                          </label>
                          <div className="flex items-center gap-2">
                            <div className="relative">
                              <Calendar className="w-4 h-4 text-[#647084] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="attendance-date"
                                type="date"
                                value={attendanceDate}
                                onChange={(e) => {
                                  setAttendanceDate(e.target.value);
                                  setFeedback(null);
                                }}
                                className="border border-slate-300 rounded-md pl-9 pr-3 py-2 text-sm tabular-nums bg-white"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setAttendanceDate(getTodayIsoDate());
                                setFeedback(null);
                              }}
                              className="px-3 py-2 rounded-md border border-slate-300 text-xs font-medium text-[#17253B] hover:bg-[#F4F6FA]"
                            >
                              Hoje
                            </button>
                          </div>
                        </div>

                        <div className="text-xs text-[#647084] pb-2">
                          <span className="capitalize font-medium text-[#17253B] block">
                            {formatDateLongPtBr(attendanceDate)}
                          </span>
                          <span>
                            {hasSavedCallForDate
                              ? 'Chamada já registrada para esta data (modo edição)'
                              : 'Nova chamada para esta data'}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="relative">
                          <Search className="w-4 h-4 text-[#647084] absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            aria-label="Pesquisar aluno na chamada"
                            placeholder="Filtrar aluno..."
                            value={attendanceSearch}
                            onChange={(e) => setAttendanceSearch(e.target.value)}
                            className="border border-slate-300 rounded-md pl-9 pr-3 py-2 text-xs sm:text-sm w-48 sm:w-56"
                          />
                        </div>
                        {currentStudents.length > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllPresent}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#233B78] text-[#233B78] hover:bg-[#F4F6FA] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                          >
                            <Check className="w-4 h-4" />
                            Marcar todos como presentes
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Contadores em tempo real da chamada */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
                      <div className="bg-[#F4F6FA] rounded-md px-3.5 py-2.5">
                        <p className="text-[11px] text-[#647084]">Total de alunos</p>
                        <p className="text-lg font-bold text-[#17253B] tabular-nums">
                          {dayAttendanceSummary.total}
                        </p>
                      </div>
                      <div className="bg-[#F4F6FA] rounded-md px-3.5 py-2.5">
                        <p className="text-[11px] text-[#647084]">Presentes</p>
                        <p className="text-lg font-bold text-emerald-700 tabular-nums">
                          {dayAttendanceSummary.present}
                        </p>
                      </div>
                      <div className="bg-[#F4F6FA] rounded-md px-3.5 py-2.5">
                        <p className="text-[11px] text-[#647084]">Ausentes</p>
                        <p className="text-lg font-bold text-red-600 tabular-nums">
                          {dayAttendanceSummary.absent}
                        </p>
                      </div>
                      <div className="bg-[#F4F6FA] rounded-md px-3.5 py-2.5">
                        <p className="text-[11px] text-[#647084]">Frequência do dia</p>
                        <p className="text-lg font-bold text-[#233B78] tabular-nums">
                          {dayAttendanceSummary.total > 0
                            ? `${formatDecimalPtBr(dayAttendanceSummary.pct, 1)}%`
                            : '—'}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Lista organizada de chamada */}
                  <form
                    onSubmit={handleSaveAttendance}
                    className="bg-white border border-slate-200 rounded-lg overflow-hidden"
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
                          <tr>
                            <th className="px-4 py-3 font-semibold">RA</th>
                            <th className="px-4 py-3 font-semibold">Nome completo</th>
                            <th className="px-4 py-3 font-semibold text-right">
                              Frequência acumulada
                            </th>
                            <th className="px-4 py-3 font-semibold text-right">Situação na aula</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredAttendanceStudents.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="px-4 py-8 text-center text-[#647084]">
                                {currentStudents.length === 0
                                  ? 'Nenhum aluno ativo matriculado nesta turma.'
                                  : 'Nenhum aluno encontrado para o filtro informado.'}
                              </td>
                            </tr>
                          ) : (
                            filteredAttendanceStudents.map((s) => {
                              const isPresent = attendanceMap[s.id] ?? true;
                              const acc = studentOverallAttendanceMap[s.id];
                              const accPct =
                                acc && acc.total > 0 ? (acc.present / acc.total) * 100 : null;

                              return (
                                <tr key={s.id} className="hover:bg-[#F4F6FA]/50">
                                  <td className="px-4 py-3 font-mono text-xs text-[#233B78] tabular-nums whitespace-nowrap">
                                    {s.ra}
                                  </td>
                                  <td className="px-4 py-3 font-medium text-[#17253B]">
                                    {s.perfil?.nome_completo || 'Aluno'}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-xs text-[#647084]">
                                    {accPct !== null
                                      ? `${formatDecimalPtBr(accPct, 1)}% (${acc.present}/${acc.total})`
                                      : '—'}
                                  </td>
                                  <td className="px-4 py-3 text-right whitespace-nowrap">
                                    <div className="inline-flex rounded-md border border-slate-200 bg-[#F4F6FA] p-0.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setAttendanceMap((prev) => ({ ...prev, [s.id]: true }))
                                        }
                                        className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                                          isPresent
                                            ? 'bg-emerald-600 text-white'
                                            : 'text-[#647084] hover:text-[#17253B]'
                                        }`}
                                      >
                                        Presente
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setAttendanceMap((prev) => ({ ...prev, [s.id]: false }))
                                        }
                                        className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                                          !isPresent
                                            ? 'bg-red-600 text-white'
                                            : 'text-[#647084] hover:text-[#17253B]'
                                        }`}
                                      >
                                        Ausente
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>

                    {currentStudents.length > 0 && (
                      <div className="px-4 py-4 bg-[#F4F6FA] border-t border-slate-200 flex items-center justify-end">
                        <button
                          type="submit"
                          disabled={savingAttendance}
                          className="px-5 py-2.5 rounded-md bg-[#17274F] hover:bg-[#233B78] text-white text-sm font-semibold transition-colors disabled:opacity-60"
                        >
                          {savingAttendance ? 'Salvando chamada...' : 'Salvar chamada'}
                        </button>
                      </div>
                    )}
                  </form>

                  {/* Histórico de chamadas */}
                  <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                      <div>
                        <h3 className="text-base font-bold text-[#17253B]">
                          Histórico de chamadas
                        </h3>
                        <p className="text-xs text-[#647084]">
                          Chamadas já registradas para {currentOffer.disciplina?.nome}
                        </p>
                      </div>
                      <span className="text-xs text-[#647084] tabular-nums">
                        {attendanceHistory.length} aula(s) registrada(s)
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
                          <tr>
                            <th className="px-4 py-3 font-semibold">Data</th>
                            <th className="px-4 py-3 font-semibold text-right">Presentes</th>
                            <th className="px-4 py-3 font-semibold text-right">Ausentes</th>
                            <th className="px-4 py-3 font-semibold text-right">Frequência</th>
                            <th className="px-4 py-3 font-semibold text-right">Ação</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {attendanceHistory.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-[#647084]">
                                Nenhuma chamada registrada para esta disciplina até o momento.
                              </td>
                            </tr>
                          ) : (
                            attendanceHistory.map((item) => {
                              const pct =
                                item.total > 0 ? (item.present / item.total) * 100 : 0;
                              const isSelectedDate = item.date === attendanceDate;
                              return (
                                <tr
                                  key={item.date}
                                  className={
                                    isSelectedDate ? 'bg-[#F4F6FA]' : 'hover:bg-[#F4F6FA]/50'
                                  }
                                >
                                  <td className="px-4 py-3 font-medium text-[#17253B] tabular-nums">
                                    {formatDatePtBr(item.date)}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-emerald-700 font-semibold">
                                    {item.present}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums text-red-600 font-semibold">
                                    {item.absent}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#233B78]">
                                    {formatDecimalPtBr(pct, 1)}%
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAttendanceDate(item.date);
                                        setFeedback(null);
                                      }}
                                      className="text-xs font-semibold text-[#233B78] hover:underline"
                                    >
                                      {isSelectedDate ? 'Em edição' : 'Carregar chamada'}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}

              {/* =================================================================
               * 6. MEU PERFIL
               * ===============================================================*/}
              {section === 'profile' && (
                <div className="space-y-6">
                  <section className="bg-white border border-slate-200 rounded-lg p-6">
                    <h2 className="text-base font-bold text-[#17253B] mb-4">
                      Dados institucionais do docente
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-[#647084]">E-mail institucional</p>
                        <p className="font-medium text-[#17253B] mt-0.5">
                          {profile?.email || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#647084]">Registro docente</p>
                        <p className="font-mono text-[#233B78] mt-0.5">
                          {professor?.registro_docente || 'Pendente'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#647084]">Titulação</p>
                        <p className="font-medium text-[#17253B] mt-0.5">
                          {professor?.titulacao || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#647084]">Área de atuação</p>
                        <p className="font-medium text-[#17253B] mt-0.5">
                          {professor?.area_atuacao || '—'}
                        </p>
                      </div>
                    </div>
                  </section>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <form
                      onSubmit={handleSaveProfile}
                      className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
                    >
                      <h3 className="text-base font-bold text-[#17253B]">
                        Atualizar informações pessoais
                      </h3>
                      <div>
                        <label
                          htmlFor="prof-name"
                          className="block text-xs font-semibold text-[#17253B] mb-1.5"
                        >
                          Nome completo
                        </label>
                        <input
                          id="prof-name"
                          type="text"
                          required
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="prof-phone"
                          className="block text-xs font-semibold text-[#17253B] mb-1.5"
                        >
                          Telefone
                        </label>
                        <input
                          id="prof-phone"
                          type="text"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          placeholder="(31) 99999-0000"
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="px-4 py-2 rounded-md bg-[#233B78] hover:bg-[#17274F] text-white text-sm font-semibold disabled:opacity-60"
                      >
                        {savingProfile ? 'Salvando...' : 'Salvar alterações'}
                      </button>
                    </form>

                    <form
                      onSubmit={handleSavePassword}
                      className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
                    >
                      <h3 className="text-base font-bold text-[#17253B]">Segurança e senha</h3>
                      <div>
                        <label
                          htmlFor="prof-new-pass"
                          className="block text-xs font-semibold text-[#17253B] mb-1.5"
                        >
                          Nova senha (mínimo 8 caracteres)
                        </label>
                        <input
                          id="prof-new-pass"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="prof-confirm-pass"
                          className="block text-xs font-semibold text-[#17253B] mb-1.5"
                        >
                          Confirmar nova senha
                        </label>
                        <input
                          id="prof-confirm-pass"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingPassword}
                        className="px-4 py-2 rounded-md bg-[#17274F] hover:bg-[#233B78] text-white text-sm font-semibold disabled:opacity-60"
                      >
                        {savingPassword ? 'Atualizando...' : 'Atualizar senha'}
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal de confirmação antes de excluir avaliação */}
      {evalToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-eval-title"
          className="fixed inset-0 z-50 bg-[#101C39]/50 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 space-y-4">
            <h2 id="delete-eval-title" className="text-lg font-bold text-[#17253B]">
              Confirmar exclusão de avaliação
            </h2>
            <p className="text-sm text-[#647084]">
              Deseja excluir a avaliação{' '}
              <strong className="text-[#17253B]">{evalToDelete.titulo}</strong> (
              {formatDatePtBr(evalToDelete.data_avaliacao)})?
            </p>
            {(() => {
              const linkedCount = allGrades.filter(
                (g) => g.avaliacao_id === evalToDelete.id
              ).length;
              return linkedCount > 0 ? (
                <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-xs text-amber-900">
                  Atenção: existem <strong>{linkedCount}</strong> nota(s) já lançada(s) nesta
                  avaliação que também serão removidas permanentemente.
                </div>
              ) : null;
            })()}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEvalToDelete(null)}
                disabled={deletingEval}
                className="px-4 py-2 rounded-md border border-slate-300 text-sm font-medium text-[#17253B] hover:bg-[#F4F6FA]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteEvaluation}
                disabled={deletingEval}
                className="px-4 py-2 rounded-md bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-60"
              >
                {deletingEval ? 'Excluindo...' : 'Excluir avaliação'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
