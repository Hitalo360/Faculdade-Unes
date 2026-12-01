import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, CalendarCheck, FileSpreadsheet, LogOut, Users } from 'lucide-react';
import { UnesLogo } from '../../components/UnesLogo';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import type { Aluno, Avaliacao, Professor, TurmaDisciplina } from '../../types/database';

export function ProfessorPortalPage() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const [professor, setProfessor] = useState<Professor | null>(null);
  const [offers, setOffers] = useState<TurmaDisciplina[]>([]);
  const [selectedOfferId, setSelectedOfferId] = useState('');
  const [students, setStudents] = useState<Aluno[]>([]);
  const [evaluations, setEvaluations] = useState<Avaliacao[]>([]);
  const [loading, setLoading] = useState(true);

  const [newEvalTitle, setNewEvalTitle] = useState('');
  const [selectedEvalId, setSelectedEvalId] = useState('');
  const [gradeValues, setGradeValues] = useState<Record<string, string>>({});
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().slice(0, 10));
  const [attendanceMap, setAttendanceMap] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadProfessor() {
      if (!supabase || !profile?.id) {
        if (active) setLoading(false);
        return;
      }

      try {
        setLoadError(null);
        const { data: profData, error: profError } = await supabase
          .from('professores')
          .select('*')
          .eq('perfil_id', profile.id)
          .maybeSingle();

        if (!active) return;

        if (profError) {
          setLoadError('Não foi possível consultar seu cadastro docente no momento.');
          setLoading(false);
          return;
        }

        if (!profData) {
          setLoading(false);
          return;
        }

        setProfessor(profData as Professor);

        const { data: tdData, error: tdError } = await supabase
          .from('turmas_disciplinas')
          .select('*, turma:turmas(*), disciplina:disciplinas(*)')
          .eq('professor_id', profData.id);

        if (!active) return;

        if (tdError) {
          setLoadError('Não foi possível carregar as turmas e disciplinas alocadas.');
        } else if (tdData) {
          const list = tdData as unknown as TurmaDisciplina[];
          setOffers(list);
          if (list[0]) setSelectedOfferId(list[0].id);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfessor();
    return () => {
      active = false;
    };
  }, [profile?.id]);

  useEffect(() => {
    let active = true;

    async function loadOfferDetails() {
      if (!supabase || !selectedOfferId) return;
      const offer = offers.find((o) => o.id === selectedOfferId);
      if (!offer) return;

      const [matRes, evalRes] = await Promise.all([
        supabase
          .from('matriculas')
          .select('aluno:alunos(id, ra, perfil:perfis(nome_completo))')
          .eq('turma_id', offer.turma_id)
          .eq('status', 'ativa'),
        supabase
          .from('avaliacoes')
          .select('*')
          .eq('turma_disciplina_id', selectedOfferId)
          .order('data_avaliacao'),
      ]);

      if (!active) return;

      if (matRes.error || evalRes.error) {
        setFeedback('Não foi possível carregar alunos ou avaliações desta turma.');
      }

      const loadedStudents = (matRes.data || [])
        .map((r: { aluno: unknown }) => r.aluno as Aluno)
        .filter(Boolean);
      setStudents(loadedStudents);

      const evalList = (evalRes.data || []) as Avaliacao[];
      setEvaluations(evalList);
      setSelectedEvalId(evalList[0]?.id || '');
    }

    loadOfferDetails();
    return () => {
      active = false;
    };
  }, [selectedOfferId, offers]);

  useEffect(() => {
    let active = true;

    async function loadExistingGrades() {
      if (!supabase || !selectedEvalId) {
        setGradeValues({});
        return;
      }

      const { data, error } = await supabase
        .from('notas')
        .select('aluno_id, valor')
        .eq('avaliacao_id', selectedEvalId);

      if (!active) return;
      if (error) {
        setFeedback('Não foi possível carregar notas já lançadas para esta avaliação.');
        return;
      }

      const map: Record<string, string> = {};
      for (const row of data ?? []) {
        map[String(row.aluno_id)] = String(row.valor);
      }
      setGradeValues(map);
    }

    loadExistingGrades();
    return () => {
      active = false;
    };
  }, [selectedEvalId]);

  useEffect(() => {
    let active = true;

    async function loadExistingAttendance() {
      if (!supabase || !selectedOfferId || !attendanceDate || students.length === 0) return;

      const { data, error } = await supabase
        .from('frequencias')
        .select('aluno_id, presente')
        .eq('turma_disciplina_id', selectedOfferId)
        .eq('data_aula', attendanceDate);

      if (!active) return;
      if (error) {
        setFeedback('Não foi possível consultar a chamada da data selecionada.');
        return;
      }

      const map: Record<string, boolean> = {};
      students.forEach((s) => {
        map[s.id] = true;
      });
      for (const row of data ?? []) {
        map[String(row.aluno_id)] = Boolean(row.presente);
      }
      setAttendanceMap(map);
    }

    loadExistingAttendance();
    return () => {
      active = false;
    };
  }, [selectedOfferId, attendanceDate, students]);

  async function handleCreateEvaluation(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !selectedOfferId || !newEvalTitle.trim()) return;
    setFeedback(null);
    const { data, error } = await supabase
      .from('avaliacoes')
      .insert({
        turma_disciplina_id: selectedOfferId,
        titulo: newEvalTitle.trim(),
        peso: 1,
        nota_maxima: 10,
      })
      .select()
      .single();

    if (error) {
      setFeedback(error.message);
      return;
    }

    setNewEvalTitle('');
    if (data) {
      const created = data as Avaliacao;
      setEvaluations((prev) => [...prev, created]);
      setSelectedEvalId(created.id);
    }
  }

  const selectedEvaluation = evaluations.find((ev) => ev.id === selectedEvalId);
  const currentMaxGrade = Number(selectedEvaluation?.nota_maxima ?? 10);

  async function handleSaveGrades(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !selectedEvalId || !professor) return;

    const rows = students
      .filter((s) => gradeValues[s.id] !== undefined && gradeValues[s.id] !== '')
      .map((s) => ({
        avaliacao_id: selectedEvalId,
        aluno_id: s.id,
        valor: Number(gradeValues[s.id]),
        lancado_por: professor.id,
      }));

    if (rows.length === 0) return;

    const invalid = rows.find((r) => Number.isNaN(r.valor) || r.valor < 0 || r.valor > currentMaxGrade);
    if (invalid) {
      setFeedback(`Todas as notas devem estar entre 0 e ${currentMaxGrade}.`);
      return;
    }

    const { error } = await supabase
      .from('notas')
      .upsert(rows, { onConflict: 'avaliacao_id,aluno_id' });

    setFeedback(
      error ? error.message || 'Erro ao registrar notas.' : 'Notas registradas com sucesso.'
    );
  }

  async function handleSaveAttendance(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !selectedOfferId || !professor || students.length === 0) return;

    const rows = students.map((s) => ({
      turma_disciplina_id: selectedOfferId,
      aluno_id: s.id,
      data_aula: attendanceDate,
      presente: attendanceMap[s.id] ?? true,
      registrado_por: professor.id,
    }));

    const { error } = await supabase
      .from('frequencias')
      .upsert(rows, { onConflict: 'turma_disciplina_id,aluno_id,data_aula' });

    setFeedback(
      error ? error.message || 'Erro ao salvar frequência.' : 'Frequência da aula salva com sucesso.'
    );
  }

  async function handleSignOut() {
    await signOut();
    navigate('/portal-academico', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex flex-col">
      <SeoHead
        title="Área do Professor"
        description="Portal docente da UNES Universidade."
      />

      <header className="bg-[#101C39] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/professor">
              <UnesLogo variant="light" />
            </Link>
            <span className="hidden sm:inline text-xs text-slate-300 border-l border-white/20 pl-4">
              Área do professor
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-xs text-slate-300 hover:text-white transition-colors hidden sm:inline"
            >
              Site institucional
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-xs font-medium text-white"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <section className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#52739E]">
              DOCENTE
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#17253B]">
              {profile?.nome_completo || 'Professor'}
            </h1>
            <p className="mt-1 text-sm text-[#647084]">
              {professor
                ? `${professor.titulacao} · ${professor.area_atuacao} · Registro ${professor.registro_docente}`
                : 'Cadastro docente pendente de vinculação administrativa.'}
            </p>
          </div>
        </section>

        {loadError && (
          <div className="bg-red-50 border border-red-200 rounded-md px-4 py-3 text-xs font-medium text-red-900">
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-[#647084]">
            Carregando turmas e disciplinas...
          </div>
        ) : loadError && offers.length === 0 ? null : offers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
            <h2 className="text-base font-bold text-[#17253B]">
              Nenhuma turma vinculada até o momento
            </h2>
            <p className="text-sm text-[#647084]">
              Assim que a secretaria acadêmica alocar suas disciplinas, você poderá gerenciar
              alunos, notas e frequência nesta área.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Seletor de turma/disciplina */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#17253B]">
                <BookOpen className="w-4 h-4 text-[#233B78]" />
                Turma e disciplina:
              </div>
              <select
                value={selectedOfferId}
                onChange={(e) => {
                  setSelectedOfferId(e.target.value);
                  setFeedback(null);
                }}
                className="flex-1 min-w-[260px] border border-slate-300 rounded-md px-3 py-2 text-sm"
              >
                {offers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.turma?.codigo} — {o.disciplina?.nome} ({o.turma?.turno})
                  </option>
                ))}
              </select>
            </div>

            {feedback && (
              <div className="bg-white border border-[#233B78]/30 text-[#17274F] rounded-md px-4 py-3 text-sm font-medium">
                {feedback}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Registro de Notas */}
              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-[#233B78]" />
                  <h2 className="text-base font-bold text-[#17253B]">Registrar notas</h2>
                </div>

                <form onSubmit={handleCreateEvaluation} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Nova avaliação (ex.: Prova 1)"
                    value={newEvalTitle}
                    onChange={(e) => setNewEvalTitle(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-md px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-md bg-[#233B78] text-white text-xs font-semibold"
                  >
                    Criar
                  </button>
                </form>

                {evaluations.length === 0 ? (
                  <p className="text-xs text-[#647084]">
                    Crie uma avaliação acima para lançar notas dos alunos.
                  </p>
                ) : (
                  <form onSubmit={handleSaveGrades} className="space-y-3">
                    <select
                      value={selectedEvalId}
                      onChange={(e) => setSelectedEvalId(e.target.value)}
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-xs font-medium"
                    >
                      {evaluations.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.titulo} (máx. {ev.nota_maxima})
                        </option>
                      ))}
                    </select>

                    {students.length === 0 ? (
                      <p className="text-xs text-[#647084]">Nenhum aluno matriculado nesta turma.</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {students.map((s) => (
                          <div key={s.id} className="py-2 flex items-center justify-between gap-3">
                            <span className="text-xs font-medium text-[#17253B]">
                              {s.ra} — {s.perfil?.nome_completo}
                            </span>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              max={currentMaxGrade}
                              placeholder="0.0"
                              value={gradeValues[s.id] ?? ''}
                              onChange={(e) =>
                                setGradeValues((prev) => ({ ...prev, [s.id]: e.target.value }))
                              }
                              className="w-20 border border-slate-300 rounded px-2 py-1 text-xs text-right tabular-nums"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {students.length > 0 && (
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-md bg-[#17274F] text-white text-xs font-semibold"
                      >
                        Salvar notas
                      </button>
                    )}
                  </form>
                )}
              </section>

              {/* Registro de Frequência */}
              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-[#233B78]" />
                    <h2 className="text-base font-bold text-[#17253B]">Registrar frequência</h2>
                  </div>
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                    className="border border-slate-300 rounded px-2.5 py-1 text-xs"
                  />
                </div>

                {students.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#647084] flex flex-col items-center gap-2">
                    <Users className="w-5 h-5 text-slate-400" />
                    Nenhum aluno matriculado nesta turma.
                  </div>
                ) : (
                  <form onSubmit={handleSaveAttendance} className="space-y-3">
                    <div className="divide-y divide-slate-100">
                      {students.map((s) => (
                        <label
                          key={s.id}
                          className="py-2 flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <span className="text-xs font-medium text-[#17253B]">
                            {s.ra} — {s.perfil?.nome_completo}
                          </span>
                          <input
                            type="checkbox"
                            checked={attendanceMap[s.id] ?? true}
                            onChange={(e) =>
                              setAttendanceMap((prev) => ({
                                ...prev,
                                [s.id]: e.target.checked,
                              }))
                            }
                          />
                        </label>
                      ))}
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-md bg-[#17274F] text-white text-xs font-semibold"
                    >
                      Salvar chamada
                    </button>
                  </form>
                )}
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
