import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, CalendarCheck, FileSpreadsheet, GraduationCap, LogOut, User } from 'lucide-react';
import { UnesLogo } from '../../components/UnesLogo';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import type { Aluno, Frequencia, GradeCurricularItem, Matricula, Nota, TurmaDisciplina } from '../../types/database';

type TabKey = 'resumo' | 'notas' | 'frequencia' | 'disciplinas' | 'grade' | 'perfil';

export function StudentPortalPage() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<TabKey>('resumo');
  const [aluno, setAluno] = useState<Aluno | null>(null);
  const [matriculas, setMatriculas] = useState<Matricula[]>([]);
  const [disciplinasTurma, setDisciplinasTurma] = useState<TurmaDisciplina[]>([]);
  const [grade, setGrade] = useState<GradeCurricularItem[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [frequencias, setFrequencias] = useState<Frequencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadStudentData() {
      if (!supabase || !profile?.id) {
        if (active) setLoading(false);
        return;
      }

      try {
        setLoadError(null);
        const { data: alunoData, error: alunoError } = await supabase
          .from('alunos')
          .select('*, curso:cursos(id, nome, tipo_formacao)')
          .eq('perfil_id', profile.id)
          .maybeSingle();

        if (!active) return;

        if (alunoError) {
          setLoadError('Não foi possível consultar seu registro acadêmico no momento.');
          setLoading(false);
          return;
        }

        if (!alunoData) {
          setLoading(false);
          return;
        }

        const typedAluno = alunoData as Aluno;
        setAluno(typedAluno);

        const [matRes, gradeRes, notasRes, freqRes] = await Promise.all([
          supabase
            .from('matriculas')
            .select('*, turma:turmas(id, codigo, nome, semestre_letivo, turno)')
            .eq('aluno_id', typedAluno.id),
          supabase
            .from('grades_curriculares')
            .select('*, disciplina:disciplinas(*)')
            .eq('curso_id', typedAluno.curso_id)
            .order('semestre'),
          supabase
            .from('notas')
            .select('*, avaliacao:avaliacoes(id, titulo, peso, nota_maxima, data_avaliacao, turma_disciplina:turmas_disciplinas(disciplina:disciplinas(nome, codigo)))')
            .eq('aluno_id', typedAluno.id),
          supabase
            .from('frequencias')
            .select('*')
            .eq('aluno_id', typedAluno.id)
            .order('data_aula', { ascending: false }),
        ]);

        if (!active) return;

        if (matRes.error || gradeRes.error || notasRes.error || freqRes.error) {
          setLoadError('Alguns registros acadêmicos não puderam ser carregados no momento.');
        }

        const loadedMats = (matRes.data || []) as Matricula[];
        setMatriculas(loadedMats);
        setGrade((gradeRes.data || []) as GradeCurricularItem[]);
        setNotas((notasRes.data || []) as Nota[]);
        setFrequencias((freqRes.data || []) as Frequencia[]);

        const turmaIds = loadedMats.map((m) => m.turma_id).filter(Boolean);
        if (turmaIds.length > 0) {
          const { data: tdData, error: tdError } = await supabase
            .from('turmas_disciplinas')
            .select('*, disciplina:disciplinas(*), professor:professores(perfil:perfis(nome_completo))')
            .in('turma_id', turmaIds);
          if (active && tdError) {
            setLoadError('Não foi possível carregar as disciplinas alocadas às suas turmas.');
          } else if (active && tdData) {
            setDisciplinasTurma(tdData as unknown as TurmaDisciplina[]);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadStudentData();
    return () => {
      active = false;
    };
  }, [profile?.id]);

  async function handleSignOut() {
    await signOut();
    navigate('/portal-academico', { replace: true });
  }

  const totalPresencas = frequencias.filter((f) => f.presente).length;
  const freqPercent =
    frequencias.length > 0 ? Math.round((totalPresencas / frequencias.length) * 100) : null;

  const tabs: Array<{ key: TabKey; label: string; icon: typeof GraduationCap }> = [
    { key: 'resumo', label: 'Matrícula', icon: GraduationCap },
    { key: 'notas', label: 'Notas', icon: FileSpreadsheet },
    { key: 'frequencia', label: 'Frequência', icon: CalendarCheck },
    { key: 'disciplinas', label: 'Disciplinas', icon: BookOpen },
    { key: 'grade', label: 'Grade curricular', icon: FileSpreadsheet },
    { key: 'perfil', label: 'Perfil acadêmico', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex flex-col">
      <SeoHead title="Área do Aluno" description="Portal acadêmico do estudante UNES Universidade." />

      <header className="bg-[#101C39] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/aluno">
              <UnesLogo variant="light" />
            </Link>
            <span className="hidden sm:inline text-xs text-slate-300 border-l border-white/20 pl-4">
              Área do aluno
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
        {/* Cabeçalho do aluno */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#52739E]">
              ESTUDANTE
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#17253B]">
              {profile?.nome_completo || 'Aluno'}
            </h1>
            <p className="mt-1 text-sm text-[#647084]">
              {aluno
                ? `${aluno.curso?.nome || 'Curso'} · RA ${aluno.ra}`
                : 'Registro acadêmico pendente de vinculação pela secretaria.'}
            </p>
          </div>

          <div className="flex items-center gap-6 text-right">
            <div>
              <p className="text-xs text-[#647084]">Frequência geral</p>
              <p className="text-lg font-bold text-[#17253B] tabular-nums">
                {freqPercent !== null ? `${freqPercent}%` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#647084]">Situação</p>
              <p className="text-sm font-semibold text-[#233B78] capitalize">
                {aluno?.status_academico || 'Aguardando'}
              </p>
            </div>
          </div>
        </section>

        {/* Navegação interna */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors ${
                  tab === item.key
                    ? 'bg-[#17274F] text-white'
                    : 'bg-white border border-slate-200 text-[#17253B] hover:border-[#233B78]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {loadError && (
          <div className="bg-red-50 border border-red-200 rounded-md px-4 py-3 text-xs font-medium text-red-900">
            {loadError}
          </div>
        )}

        {/* Conteúdo da aba */}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-[#647084]">
            Carregando informações acadêmicas...
          </div>
        ) : !aluno ? (
          loadError ? null : (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
              <h2 className="text-base font-bold text-[#17253B]">
                Matrícula acadêmica ainda não vinculada
              </h2>
              <p className="text-sm text-[#647084] max-w-lg mx-auto">
                Seu usuário está autenticado, mas ainda não há registro de aluno ou matrícula ativa
                associada à sua conta pela secretaria acadêmica.
              </p>
            </div>
          )
        ) : (
          <>
            {tab === 'resumo' && (
              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#17253B]">Informações da matrícula</h2>
                {matriculas.length === 0 ? (
                  <p className="text-sm text-[#647084]">
                    Nenhuma matrícula em turma registrada até o momento.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {matriculas.map((m) => (
                      <div key={m.id} className="py-3 flex flex-wrap justify-between gap-4 text-sm">
                        <div>
                          <p className="font-semibold text-[#17253B]">
                            {m.turma?.codigo} — {m.turma?.nome}
                          </p>
                          <p className="text-xs text-[#647084]">
                            Semestre {m.turma?.semestre_letivo} · Turno {m.turma?.turno}
                          </p>
                        </div>
                        <span className="text-xs font-semibold uppercase text-[#233B78]">
                          {m.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'notas' && (
              <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Disciplina</th>
                      <th className="px-4 py-3 font-semibold">Avaliação</th>
                      <th className="px-4 py-3 font-semibold text-right">Nota</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {notas.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-[#647084]">
                          Nenhuma nota lançada até o momento.
                        </td>
                      </tr>
                    ) : (
                      notas.map((n) => (
                        <tr key={n.id}>
                          <td className="px-4 py-3 font-medium text-[#17253B]">
                            {n.avaliacao?.turma_disciplina?.disciplina?.nome || 'Disciplina'}
                          </td>
                          <td className="px-4 py-3 text-[#647084]">{n.avaliacao?.titulo}</td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#17253B]">
                            {Number(n.valor).toFixed(1)} /{' '}
                            {Number(n.avaliacao?.nota_maxima || 10).toFixed(1)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </section>
            )}

            {tab === 'frequencia' && (
              <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Data da aula</th>
                      <th className="px-4 py-3 font-semibold">Situação</th>
                      <th className="px-4 py-3 font-semibold">Observação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {frequencias.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-[#647084]">
                          Nenhum registro de frequência lançado até o momento.
                        </td>
                      </tr>
                    ) : (
                      frequencias.map((f) => (
                        <tr key={f.id}>
                          <td className="px-4 py-3 tabular-nums">
                            {new Date(`${f.data_aula}T12:00:00`).toLocaleDateString('pt-BR')}
                          </td>
                          <td className="px-4 py-3 font-semibold text-xs">
                            <span className={f.presente ? 'text-emerald-700' : 'text-red-600'}>
                              {f.presente ? 'Presente' : 'Falta'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[#647084]">{f.justificativa || '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </section>
            )}

            {tab === 'disciplinas' && (
              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#17253B]">Disciplinas em curso</h2>
                {disciplinasTurma.length === 0 ? (
                  <p className="text-sm text-[#647084]">
                    Nenhuma disciplina alocada às suas turmas no momento.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {disciplinasTurma.map((td) => (
                      <div key={td.id} className="border border-slate-200 rounded-md p-4">
                        <p className="font-mono text-xs text-[#52739E]">
                          {td.disciplina?.codigo}
                        </p>
                        <h3 className="font-semibold text-[#17253B] mt-0.5">
                          {td.disciplina?.nome}
                        </h3>
                        <p className="text-xs text-[#647084] mt-1">
                          Docente: {td.professor?.perfil?.nome_completo || 'A definir'}
                        </p>
                        <p className="text-xs text-[#647084]">
                          {td.sala || 'Campus Betim'} · {td.horario || 'Horário a confirmar'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'grade' && (
              <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Semestre</th>
                      <th className="px-4 py-3 font-semibold">Código</th>
                      <th className="px-4 py-3 font-semibold">Disciplina</th>
                      <th className="px-4 py-3 font-semibold text-right">CH</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {grade.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-[#647084]">
                          Grade curricular sem componentes cadastrados.
                        </td>
                      </tr>
                    ) : (
                      grade.map((g) => (
                        <tr key={g.id}>
                          <td className="px-4 py-3 tabular-nums">{g.semestre}º</td>
                          <td className="px-4 py-3 font-mono text-xs text-[#233B78]">
                            {g.disciplina?.codigo}
                          </td>
                          <td className="px-4 py-3 font-medium text-[#17253B]">
                            {g.disciplina?.nome}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-[#647084]">
                            {g.disciplina?.carga_horaria}h
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </section>
            )}

            {tab === 'perfil' && (
              <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-3 text-sm">
                <h2 className="text-lg font-bold text-[#17253B]">Perfil acadêmico</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <p className="text-xs text-[#647084]">Nome completo</p>
                    <p className="font-medium text-[#17253B]">{profile?.nome_completo}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#647084]">E-mail institucional</p>
                    <p className="font-medium text-[#17253B]">{profile?.email}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#647084]">RA</p>
                    <p className="font-mono text-[#17253B]">{aluno.ra}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#647084]">Curso</p>
                    <p className="font-medium text-[#17253B]">{aluno.curso?.nome}</p>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
