import { useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  GraduationCap,
  Inbox,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminLayout } from './AdminLayout';
import { SeoHead } from '../../components/SeoHead';
import { supabase } from '../../lib/supabase';

interface DashboardMetrics {
  totalAlunos: number;
  totalProfessores: number;
  cursosAtivos: number;
  inscricoesPendentes: number;
  matriculasAtivas: number;
  mensagensNaoRespondidas: number;
}

interface MonthlySeriesItem {
  label: string;
  count: number;
}

interface CourseDistItem {
  cursoNome: string;
  count: number;
}

export function AdminDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalAlunos: 0,
    totalProfessores: 0,
    cursosAtivos: 0,
    inscricoesPendentes: 0,
    matriculasAtivas: 0,
    mensagensNaoRespondidas: 0,
  });
  const [monthlyInscricoes, setMonthlyInscricoes] = useState<MonthlySeriesItem[]>([]);
  const [studentsByCourse, setStudentsByCourse] = useState<CourseDistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      if (!supabase) {
        if (active) {
          setErrorMsg('Serviço de banco de dados não configurado.');
          setLoading(false);
        }
        return;
      }

      try {
        setErrorMsg(null);
        const [
          alunosRes,
          profsRes,
          cursosRes,
          inscPendRes,
          matAtivasRes,
          msgRes,
          allInscRes,
          alunosCursosRes,
        ] = await Promise.all([
          supabase.from('alunos').select('id', { count: 'exact', head: true }),
          supabase.from('professores').select('id', { count: 'exact', head: true }),
          supabase.from('cursos').select('id', { count: 'exact', head: true }).eq('ativo', true),
          supabase
            .from('inscricoes')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'pendente'),
          supabase
            .from('matriculas')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'ativa'),
          supabase
            .from('contatos')
            .select('id', { count: 'exact', head: true })
            .in('status', ['novo', 'em_atendimento']),
          supabase.from('inscricoes').select('criado_em').order('criado_em', { ascending: true }),
          supabase.from('alunos').select('curso:cursos(nome)'),
        ]);

        if (!active) return;

        const firstError = [
          alunosRes.error,
          profsRes.error,
          cursosRes.error,
          inscPendRes.error,
          matAtivasRes.error,
          msgRes.error,
          allInscRes.error,
          alunosCursosRes.error,
        ].find(Boolean);

        if (firstError) {
          setErrorMsg('Não foi possível carregar os indicadores institucionais no momento.');
        }

        setMetrics({
          totalAlunos: alunosRes.count ?? 0,
          totalProfessores: profsRes.count ?? 0,
          cursosAtivos: cursosRes.count ?? 0,
          inscricoesPendentes: inscPendRes.count ?? 0,
          matriculasAtivas: matAtivasRes.count ?? 0,
          mensagensNaoRespondidas: msgRes.count ?? 0,
        });

        // Evolução mensal das inscrições (últimos 6 meses)
        const now = new Date();
        const buckets: MonthlySeriesItem[] = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const label = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
            .format(d)
            .replace('.', '');
          buckets.push({ label, count: 0 });
        }

        const rows = allInscRes.data ?? [];
        for (const r of rows) {
          const dt = new Date(String(r.criado_em));
          const diffMonths =
            (now.getFullYear() - dt.getFullYear()) * 12 + (now.getMonth() - dt.getMonth());
          if (diffMonths >= 0 && diffMonths < 6) {
            buckets[5 - diffMonths].count += 1;
          }
        }
        setMonthlyInscricoes(buckets);

        // Distribuição de alunos por curso
        const distMap = new Map<string, number>();
        for (const row of alunosCursosRes.data ?? []) {
          const courseObj = (row as { curso?: { nome?: string } | Array<{ nome?: string }> }).curso;
          const courseName = Array.isArray(courseObj)
            ? courseObj[0]?.nome
            : courseObj?.nome;
          const name = courseName || 'Não informado';
          distMap.set(name, (distMap.get(name) ?? 0) + 1);
        }
        const distList = Array.from(distMap.entries())
          .map(([cursoNome, count]) => ({ cursoNome, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 6);
        setStudentsByCourse(distList);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const kpiCards = [
    { label: 'Total de alunos', value: metrics.totalAlunos, icon: Users },
    { label: 'Total de professores', value: metrics.totalProfessores, icon: UserCheck },
    { label: 'Cursos ativos', value: metrics.cursosAtivos, icon: GraduationCap },
    { label: 'Inscrições pendentes', value: metrics.inscricoesPendentes, icon: ClipboardList },
    { label: 'Matrículas ativas', value: metrics.matriculasAtivas, icon: BookOpen },
    { label: 'Mensagens não respondidas', value: metrics.mensagensNaoRespondidas, icon: Inbox },
  ];

  const maxMonthly = Math.max(1, ...monthlyInscricoes.map((m) => m.count));
  const maxCourse = Math.max(1, ...studentsByCourse.map((c) => c.count));

  return (
    <AdminLayout title="Dashboard">
      <SeoHead title="Painel Administrativo" description="Indicadores institucionais UNES." />

      <div className="space-y-6">
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 rounded-md px-4 py-3 text-xs font-medium text-red-900">
            {errorMsg}
          </div>
        )}
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {kpiCards.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="bg-white border border-slate-200 rounded-lg p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-medium text-[#647084]">{kpi.label}</p>
                  <p className="mt-1.5 text-2xl font-bold text-[#17253B] tabular-nums">
                    {loading ? '—' : kpi.value}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-md bg-[#F4F6FA] flex items-center justify-center text-[#233B78] shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Gráfico 1: Evolução mensal das inscrições */}
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-base font-bold text-[#17253B]">
              Evolução mensal das inscrições
            </h2>
            <p className="text-xs text-[#647084] mt-0.5">Últimos 6 meses</p>

            {loading ? (
              <div className="h-52 mt-4 bg-[#F4F6FA] rounded animate-pulse" />
            ) : monthlyInscricoes.every((m) => m.count === 0) ? (
              <div className="h-52 mt-4 flex items-center justify-center border border-dashed border-slate-200 rounded-md text-xs text-[#647084]">
                Nenhuma inscrição registrada no período.
              </div>
            ) : (
              <div className="mt-6 h-52 flex items-end justify-between gap-3 pt-4">
                {monthlyInscricoes.map((item) => {
                  const pct = Math.max(6, Math.round((item.count / maxMonthly) * 100));
                  return (
                    <div key={item.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-xs font-semibold text-[#17253B] tabular-nums">
                        {item.count}
                      </span>
                      <div className="w-full max-w-[44px] bg-[#F4F6FA] rounded-t h-36 flex items-end overflow-hidden">
                        <div
                          className="w-full bg-[#233B78] rounded-t transition-all duration-300"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-[#647084] capitalize">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Gráfico 2: Distribuição dos alunos por curso */}
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-base font-bold text-[#17253B]">
              Distribuição dos alunos por curso
            </h2>
            <p className="text-xs text-[#647084] mt-0.5">Registros acadêmicos ativos</p>

            {loading ? (
              <div className="h-52 mt-4 bg-[#F4F6FA] rounded animate-pulse" />
            ) : studentsByCourse.length === 0 ? (
              <div className="h-52 mt-4 flex items-center justify-center border border-dashed border-slate-200 rounded-md text-xs text-[#647084]">
                Nenhum aluno cadastrado até o momento.
              </div>
            ) : (
              <div className="mt-5 space-y-3.5">
                {studentsByCourse.map((item) => {
                  const pct = Math.max(8, Math.round((item.count / maxCourse) * 100));
                  return (
                    <div key={item.cursoNome} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#17253B] truncate pr-3">
                          {item.cursoNome}
                        </span>
                        <span className="font-semibold text-[#233B78] tabular-nums shrink-0">
                          {item.count}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-[#F4F6FA] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#52739E] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}
