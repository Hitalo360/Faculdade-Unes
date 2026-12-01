import { useEffect, useState, type FormEvent } from 'react';
import { AdminLayout } from './AdminLayout';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import type {
  Aluno,
  Curso,
  Disciplina,
  Matricula,
  MatriculationStatus,
  Perfil,
  Professor,
  Turma,
} from '../../types/database';

/* ============================================================================
 * 1. ALUNOS
 * ==========================================================================*/
export function AdminStudentsPage() {
  const [students, setStudents] = useState<Aluno[]>([]);
  const [profiles, setProfiles] = useState<Perfil[]>([]);
  const [courses, setCourses] = useState<Curso[]>([]);
  const [form, setForm] = useState({ perfil_id: '', ra: '', curso_id: '' });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    if (!supabase) {
      setFeedback('Serviço de banco de dados não configurado.');
      setLoading(false);
      return;
    }
    setLoading(true);
    const [aRes, pRes, cRes] = await Promise.all([
      supabase
        .from('alunos')
        .select('*, perfil:perfis(id, nome_completo, email), curso:cursos(id, nome, tipo_formacao)')
        .order('criado_em', { ascending: false }),
      supabase.from('perfis').select('*').eq('perfil', 'aluno').eq('ativo', true).order('nome_completo'),
      supabase.from('cursos').select('id, nome').eq('ativo', true).order('ordem'),
    ]);
    if (aRes.error || pRes.error || cRes.error) {
      setFeedback(aRes.error?.message || pRes.error?.message || cRes.error?.message || 'Erro ao carregar dados.');
    }
    if (aRes.data) setStudents(aRes.data as Aluno[]);
    if (pRes.data) {
      setProfiles(pRes.data as Perfil[]);
      setForm((prev) => ({ ...prev, perfil_id: prev.perfil_id || pRes.data[0]?.id || '' }));
    }
    if (cRes.data) {
      setCourses(cRes.data as Curso[]);
      setForm((prev) => ({ ...prev, curso_id: prev.curso_id || cRes.data[0]?.id || '' }));
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !form.perfil_id || !form.curso_id || !form.ra.trim()) return;
    setFeedback(null);
    const { error } = await supabase.from('alunos').insert({
      perfil_id: form.perfil_id,
      ra: form.ra.trim().toUpperCase(),
      curso_id: form.curso_id,
      status_academico: 'ativo',
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setForm((prev) => ({ ...prev, ra: '' }));
    setFeedback('Aluno vinculado com sucesso.');
    load();
  }

  return (
    <AdminLayout title="Alunos">
      <div className="space-y-6">
        {feedback && (
          <div className="bg-white border border-slate-200 rounded-md px-4 py-2.5 text-xs font-medium text-[#17274F]">
            {feedback}
          </div>
        )}
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Usuário (perfil aluno)</label>
            <select
              value={form.perfil_id}
              onChange={(e) => setForm({ ...form, perfil_id: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            >
              {profiles.length === 0 ? (
                <option value="">Nenhum usuário com perfil aluno</option>
              ) : (
                profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome_completo}
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Registro Acadêmico (RA)</label>
            <input
              type="text"
              required
              placeholder="Ex.: UNES-2026001"
              value={form.ra}
              onChange={(e) => setForm({ ...form, ra: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Curso</label>
            <select
              value={form.curso_id}
              onChange={(e) => setForm({ ...form, curso_id: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-[#17274F] text-white text-sm font-semibold hover:bg-[#233B78]"
          >
            Vincular aluno
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
              <tr>
                <th className="px-4 py-3 font-semibold">RA</th>
                <th className="px-4 py-3 font-semibold">Nome</th>
                <th className="px-4 py-3 font-semibold">Curso</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#647084]">
                    Carregando alunos...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#647084]">
                    Nenhum aluno cadastrado.
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr key={st.id}>
                    <td className="px-4 py-3 font-mono text-xs text-[#233B78]">{st.ra}</td>
                    <td className="px-4 py-3 font-medium text-[#17253B]">
                      {st.perfil?.nome_completo || '—'}
                    </td>
                    <td className="px-4 py-3 text-[#647084]">{st.curso?.nome || '—'}</td>
                    <td className="px-4 py-3 capitalize text-xs font-semibold text-emerald-700">
                      {st.status_academico}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}

/* ============================================================================
 * 2. PROFESSORES
 * ==========================================================================*/
export function AdminProfessorsPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.perfil === 'administrador';
  const [profs, setProfs] = useState<Professor[]>([]);
  const [profiles, setProfiles] = useState<Perfil[]>([]);
  const [form, setForm] = useState({
    perfil_id: '',
    registro_docente: '',
    titulacao: 'Mestre',
    area_atuacao: 'Engenharia de Software',
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    if (!supabase) {
      setFeedback('Serviço de banco de dados não configurado.');
      return;
    }
    const [prRes, pRes] = await Promise.all([
      supabase
        .from('professores')
        .select('*, perfil:perfis(id, nome_completo, email)')
        .order('criado_em', { ascending: false }),
      supabase.from('perfis').select('*').eq('perfil', 'professor').eq('ativo', true).order('nome_completo'),
    ]);
    if (prRes.error || pRes.error) {
      setFeedback(prRes.error?.message || pRes.error?.message || 'Erro ao carregar docentes.');
    }
    if (prRes.data) setProfs(prRes.data as Professor[]);
    if (pRes.data) {
      setProfiles(pRes.data as Perfil[]);
      setForm((prev) => ({ ...prev, perfil_id: prev.perfil_id || pRes.data[0]?.id || '' }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !isAdmin || !form.perfil_id || !form.registro_docente.trim()) return;
    setFeedback(null);
    const { error } = await supabase.from('professores').insert({
      perfil_id: form.perfil_id,
      registro_docente: form.registro_docente.trim().toUpperCase(),
      titulacao: form.titulacao,
      area_atuacao: form.area_atuacao,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setForm((prev) => ({ ...prev, registro_docente: '' }));
    setFeedback('Docente cadastrado com sucesso.');
    load();
  }

  return (
    <AdminLayout title="Professores">
      <div className="space-y-6">
        {feedback && (
          <div className="bg-white border border-slate-200 rounded-md px-4 py-2.5 text-xs font-medium text-[#17274F]">
            {feedback}
          </div>
        )}
        {isAdmin && (
          <form
            onSubmit={handleCreate}
            className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">Usuário (perfil professor)</label>
              <select
                value={form.perfil_id}
                onChange={(e) => setForm({ ...form, perfil_id: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              >
                {profiles.length === 0 ? (
                  <option value="">Nenhum usuário com perfil professor</option>
                ) : (
                  profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome_completo}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Registro docente</label>
              <input
                type="text"
                required
                placeholder="Ex.: DOC-001"
                value={form.registro_docente}
                onChange={(e) => setForm({ ...form, registro_docente: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Área de atuação</label>
              <input
                type="text"
                required
                value={form.area_atuacao}
                onChange={(e) => setForm({ ...form, area_atuacao: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#17274F] text-white text-sm font-semibold hover:bg-[#233B78]"
            >
              Cadastrar docente
            </button>
          </form>
        )}

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
              <tr>
                <th className="px-4 py-3 font-semibold">Registro</th>
                <th className="px-4 py-3 font-semibold">Docente</th>
                <th className="px-4 py-3 font-semibold">Titulação</th>
                <th className="px-4 py-3 font-semibold">Área</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#647084]">
                    Nenhum docente cadastrado.
                  </td>
                </tr>
              ) : (
                profs.map((pr) => (
                  <tr key={pr.id}>
                    <td className="px-4 py-3 font-mono text-xs text-[#233B78]">
                      {pr.registro_docente}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#17253B]">
                      {pr.perfil?.nome_completo || '—'}
                    </td>
                    <td className="px-4 py-3 text-[#647084]">{pr.titulacao}</td>
                    <td className="px-4 py-3 text-[#647084]">{pr.area_atuacao}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}

/* ============================================================================
 * 3. TURMAS E VÍNCULO DE DISCIPLINAS/PROFESSORES
 * ==========================================================================*/
export function AdminClassesPage() {
  const [classes, setClasses] = useState<Turma[]>([]);
  const [courses, setCourses] = useState<Curso[]>([]);
  const [disciplines, setDisciplines] = useState<Disciplina[]>([]);
  const [curriculumLinks, setCurriculumLinks] = useState<Array<{ curso_id: string; disciplina_id: string }>>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);

  const [classForm, setClassForm] = useState({
    codigo: '',
    nome: '',
    curso_id: '',
    semestre_letivo: '2026/2',
    turno: 'Noite' as 'Manhã' | 'Tarde' | 'Noite',
  });
  const [offerForm, setOfferForm] = useState({
    turma_id: '',
    disciplina_id: '',
    professor_id: '',
    sala: 'Lab 02',
    horario: '19:00 - 22:00',
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    if (!supabase) {
      setFeedback('Serviço de banco de dados não configurado.');
      return;
    }
    const [tRes, cRes, dRes, pRes, gRes] = await Promise.all([
      supabase.from('turmas').select('*, curso:cursos(id, nome)').order('codigo'),
      supabase.from('cursos').select('id, nome').eq('ativo', true).order('ordem'),
      supabase.from('disciplinas').select('*').eq('ativo', true).order('codigo'),
      supabase.from('professores').select('*, perfil:perfis(nome_completo)'),
      supabase.from('grades_curriculares').select('curso_id, disciplina_id'),
    ]);
    if (tRes.error || cRes.error || dRes.error || pRes.error || gRes.error) {
      setFeedback(
        tRes.error?.message ||
          cRes.error?.message ||
          dRes.error?.message ||
          pRes.error?.message ||
          gRes.error?.message ||
          'Erro ao carregar dados de turmas.'
      );
    }
    if (tRes.data) {
      setClasses(tRes.data as Turma[]);
      setOfferForm((prev) => ({ ...prev, turma_id: prev.turma_id || tRes.data[0]?.id || '' }));
    }
    if (cRes.data) {
      setCourses(cRes.data as Curso[]);
      setClassForm((prev) => ({ ...prev, curso_id: prev.curso_id || cRes.data[0]?.id || '' }));
    }
    if (dRes.data) {
      setDisciplines(dRes.data as Disciplina[]);
      setOfferForm((prev) => ({
        ...prev,
        disciplina_id: prev.disciplina_id || dRes.data[0]?.id || '',
      }));
    }
    if (gRes.data) {
      setCurriculumLinks(gRes.data as Array<{ curso_id: string; disciplina_id: string }>);
    }
    if (pRes.data) {
      setProfessors(pRes.data as Professor[]);
      setOfferForm((prev) => ({
        ...prev,
        professor_id: prev.professor_id || pRes.data[0]?.id || '',
      }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreateClass(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !classForm.codigo.trim() || !classForm.nome.trim()) return;
    setFeedback(null);
    const { error } = await supabase.from('turmas').insert({
      codigo: classForm.codigo.trim().toUpperCase(),
      nome: classForm.nome.trim(),
      curso_id: classForm.curso_id,
      semestre_letivo: classForm.semestre_letivo,
      turno: classForm.turno,
      ativa: true,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setClassForm((prev) => ({ ...prev, codigo: '', nome: '' }));
    setFeedback('Turma criada com sucesso.');
    load();
  }

  async function handleAssignDiscipline(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !offerForm.turma_id || !offerForm.disciplina_id) return;
    setFeedback(null);
    const { error } = await supabase.from('turmas_disciplinas').insert({
      turma_id: offerForm.turma_id,
      disciplina_id: offerForm.disciplina_id,
      professor_id: offerForm.professor_id || null,
      sala: offerForm.sala,
      horario: offerForm.horario,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setFeedback('Disciplina vinculada à turma com sucesso.');
  }

  return (
    <AdminLayout title="Turmas">
      <div className="space-y-6">
        {feedback && (
          <div className="bg-white border border-slate-200 rounded-md px-4 py-2.5 text-xs font-medium text-[#17274F]">
            {feedback}
          </div>
        )}
        <form
          onSubmit={handleCreateClass}
          className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Código</label>
            <input
              type="text"
              required
              placeholder="ADS-2026N"
              value={classForm.codigo}
              onChange={(e) => setClassForm({ ...classForm, codigo: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Nome da turma</label>
            <input
              type="text"
              required
              placeholder="Turma A — Noturno"
              value={classForm.nome}
              onChange={(e) => setClassForm({ ...classForm, nome: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Curso</label>
            <select
              value={classForm.curso_id}
              onChange={(e) => setClassForm({ ...classForm, curso_id: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Turno</label>
            <select
              value={classForm.turno}
              onChange={(e) =>
                setClassForm({
                  ...classForm,
                  turno: e.target.value as 'Manhã' | 'Tarde' | 'Noite',
                })
              }
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="Manhã">Manhã</option>
              <option value="Tarde">Tarde</option>
              <option value="Noite">Noite</option>
            </select>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-[#17274F] text-white text-sm font-semibold hover:bg-[#233B78]"
          >
            Criar turma
          </button>
        </form>

        <form
          onSubmit={handleAssignDiscipline}
          className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Turma</label>
            <select
              value={offerForm.turma_id}
              onChange={(e) => {
                const nextTurmaId = e.target.value;
                const nextClass = classes.find((c) => c.id === nextTurmaId);
                const allowedIds = new Set(
                  curriculumLinks
                    .filter((g) => g.curso_id === nextClass?.curso_id)
                    .map((g) => g.disciplina_id)
                );
                const firstAllowed = disciplines.find((d) => allowedIds.has(d.id));
                setOfferForm((prev) => ({
                  ...prev,
                  turma_id: nextTurmaId,
                  disciplina_id: firstAllowed?.id || prev.disciplina_id,
                }));
              }}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            >
              {classes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.codigo} — {t.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Disciplina</label>
            <select
              value={offerForm.disciplina_id}
              onChange={(e) => setOfferForm({ ...offerForm, disciplina_id: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            >
              {(() => {
                const selectedClass = classes.find((c) => c.id === offerForm.turma_id);
                const allowedIds = new Set(
                  curriculumLinks
                    .filter((g) => g.curso_id === selectedClass?.curso_id)
                    .map((g) => g.disciplina_id)
                );
                const filtered =
                  allowedIds.size > 0
                    ? disciplines.filter((d) => allowedIds.has(d.id))
                    : disciplines;
                return filtered.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.codigo} — {d.nome}
                  </option>
                ));
              })()}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Professor</label>
            <select
              value={offerForm.professor_id}
              onChange={(e) => setOfferForm({ ...offerForm, professor_id: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="">A definir</option>
              {professors.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.perfil?.nome_completo}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Sala / Horário</label>
            <input
              type="text"
              value={offerForm.sala}
              onChange={(e) => setOfferForm({ ...offerForm, sala: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-[#233B78] text-white text-sm font-semibold"
          >
            Alocar docente
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
              <tr>
                <th className="px-4 py-3 font-semibold">Código</th>
                <th className="px-4 py-3 font-semibold">Turma</th>
                <th className="px-4 py-3 font-semibold">Curso</th>
                <th className="px-4 py-3 font-semibold">Semestre</th>
                <th className="px-4 py-3 font-semibold">Turno</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#647084]">
                    Nenhuma turma cadastrada.
                  </td>
                </tr>
              ) : (
                classes.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3 font-mono text-xs text-[#233B78]">{t.codigo}</td>
                    <td className="px-4 py-3 font-medium text-[#17253B]">{t.nome}</td>
                    <td className="px-4 py-3 text-[#647084]">{t.curso?.nome || '—'}</td>
                    <td className="px-4 py-3 tabular-nums text-[#647084]">{t.semestre_letivo}</td>
                    <td className="px-4 py-3 text-[#647084]">{t.turno}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}

/* ============================================================================
 * 4. MATRÍCULAS
 * ==========================================================================*/
export function AdminMatriculationsPage() {
  const [matriculations, setMatriculations] = useState<Matricula[]>([]);
  const [students, setStudents] = useState<Aluno[]>([]);
  const [classes, setClasses] = useState<Turma[]>([]);
  const [form, setForm] = useState({ aluno_id: '', turma_id: '' });
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    if (!supabase) {
      setFeedback('Serviço de banco de dados não configurado.');
      return;
    }
    const [mRes, aRes, tRes] = await Promise.all([
      supabase
        .from('matriculas')
        .select('*, aluno:alunos(id, ra, perfil:perfis(nome_completo)), turma:turmas(id, codigo, nome)')
        .order('criado_em', { ascending: false }),
      supabase.from('alunos').select('id, ra, perfil:perfis(nome_completo)'),
      supabase.from('turmas').select('id, codigo, nome').eq('ativa', true),
    ]);
    if (mRes.error || aRes.error || tRes.error) {
      setFeedback(
        mRes.error?.message ||
          aRes.error?.message ||
          tRes.error?.message ||
          'Erro ao carregar matrículas.'
      );
    }
    if (mRes.data) setMatriculations(mRes.data as unknown as Matricula[]);
    if (aRes.data) {
      setStudents(aRes.data as unknown as Aluno[]);
      setForm((prev) => ({ ...prev, aluno_id: prev.aluno_id || aRes.data[0]?.id || '' }));
    }
    if (tRes.data) {
      setClasses(tRes.data as Turma[]);
      setForm((prev) => ({ ...prev, turma_id: prev.turma_id || tRes.data[0]?.id || '' }));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !form.aluno_id || !form.turma_id) return;
    setFeedback(null);
    const { error } = await supabase.from('matriculas').insert({
      aluno_id: form.aluno_id,
      turma_id: form.turma_id,
      status: 'ativa',
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setFeedback('Matrícula efetivada com sucesso.');
    load();
  }

  async function updateStatus(id: string, status: MatriculationStatus) {
    if (!supabase) return;
    setFeedback(null);
    const { error } = await supabase.from('matriculas').update({ status }).eq('id', id);
    if (error) {
      setFeedback(error.message);
      return;
    }
    load();
  }

  return (
    <AdminLayout title="Matrículas">
      <div className="space-y-6">
        {feedback && (
          <div className="bg-white border border-slate-200 rounded-md px-4 py-2.5 text-xs font-medium text-[#17274F]">
            {feedback}
          </div>
        )}
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Aluno</label>
            <select
              value={form.aluno_id}
              onChange={(e) => setForm({ ...form, aluno_id: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ra} — {s.perfil?.nome_completo}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Turma</label>
            <select
              value={form.turma_id}
              onChange={(e) => setForm({ ...form, turma_id: e.target.value })}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            >
              {classes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.codigo} — {t.nome}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-[#17274F] text-white text-sm font-semibold hover:bg-[#233B78]"
          >
            Efetivar matrícula
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
              <tr>
                <th className="px-4 py-3 font-semibold">RA</th>
                <th className="px-4 py-3 font-semibold">Aluno</th>
                <th className="px-4 py-3 font-semibold">Turma</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matriculations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#647084]">
                    Nenhuma matrícula registrada.
                  </td>
                </tr>
              ) : (
                matriculations.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 font-mono text-xs text-[#233B78]">{m.aluno?.ra}</td>
                    <td className="px-4 py-3 font-medium text-[#17253B]">
                      {m.aluno?.perfil?.nome_completo}
                    </td>
                    <td className="px-4 py-3 text-[#647084]">
                      {m.turma?.codigo} — {m.turma?.nome}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={m.status}
                        onChange={(e) =>
                          updateStatus(m.id, e.target.value as MatriculationStatus)
                        }
                        className="border border-slate-300 rounded px-2.5 py-1 text-xs"
                      >
                        <option value="ativa">Ativa</option>
                        <option value="trancada">Trancada</option>
                        <option value="concluida">Concluída</option>
                        <option value="cancelada">Cancelada</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
