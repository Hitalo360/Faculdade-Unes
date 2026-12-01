import { useEffect, useState, type FormEvent } from 'react';
import { Edit2, Plus, Trash2, Upload } from 'lucide-react';
import { AdminLayout } from './AdminLayout';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, uploadMediaFile } from '../../lib/supabase';
import type { CategoriaCurso, Curso, Disciplina, Evento, Noticia } from '../../types/database';

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/* ============================================================================
 * 1. GERENCIAMENTO DE CURSOS
 * ==========================================================================*/
export function AdminCoursesPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.perfil === 'administrador';

  const [courses, setCourses] = useState<Curso[]>([]);
  const [categories, setCategories] = useState<CategoriaCurso[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Curso> | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function loadAll() {
    if (!supabase) {
      setErrorMsg('Serviço de banco de dados não configurado.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const [cRes, catRes] = await Promise.all([
      supabase
        .from('cursos')
        .select('*, categoria:categorias_cursos(id, nome, slug)')
        .order('ordem', { ascending: true }),
      supabase.from('categorias_cursos').select('*').order('ordem', { ascending: true }),
    ]);
    if (cRes.error || catRes.error) {
      setErrorMsg(cRes.error?.message || catRes.error?.message || 'Erro ao carregar cursos.');
    }
    if (cRes.data) setCourses(cRes.data as Curso[]);
    if (catRes.data) setCategories(catRes.data as CategoriaCurso[]);
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleImageUpload(file: File) {
    setUploading(true);
    const { url, error } = await uploadMediaFile(file, 'cursos');
    setUploading(false);
    if (error) {
      setErrorMsg(error);
      return;
    }
    if (url) {
      setEditing((prev) => (prev ? { ...prev, imagem_url: url } : prev));
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !editing || !isAdmin) return;
    setErrorMsg(null);
    if (!editing.nome?.trim() || !editing.categoria_id) {
      setErrorMsg('Informe o nome e a categoria do curso.');
      return;
    }

    setSaving(true);
    const payload = {
      categoria_id: editing.categoria_id,
      slug: editing.slug?.trim() || slugify(editing.nome),
      nome: editing.nome.trim(),
      tipo_formacao: editing.tipo_formacao?.trim() || 'Tecnólogo',
      duracao: editing.duracao?.trim() || '2,5 anos',
      descricao: editing.descricao?.trim() || '',
      apresentacao: editing.apresentacao?.trim() || editing.descricao?.trim() || '',
      modalidade_proposta: editing.modalidade_proposta?.trim() || 'Presencial — Campus Betim',
      turno_padrao: editing.turno_padrao?.trim() || 'Noite',
      perfil_profissional: editing.perfil_profissional?.trim() || 'Profissional de TI.',
      mercado_trabalho: editing.mercado_trabalho?.trim() || 'Mercado regional de tecnologia.',
      areas_atuacao: editing.areas_atuacao || [],
      imagem_url: editing.imagem_url || null,
      ativo: editing.ativo ?? true,
    };

    const { error } = editing.id
      ? await supabase.from('cursos').update(payload).eq('id', editing.id)
      : await supabase.from('cursos').insert(payload);

    setSaving(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setEditing(null);
    loadAll();
  }

  async function handleToggleActive(course: Curso) {
    if (!supabase || !isAdmin) return;
    setErrorMsg(null);
    const { error } = await supabase
      .from('cursos')
      .update({ ativo: !course.ativo })
      .eq('id', course.id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    loadAll();
  }

  return (
    <AdminLayout title="Cursos">
      <div className="space-y-5">
        {errorMsg && !editing && (
          <div className="bg-red-50 border border-red-200 rounded-md px-4 py-2.5 text-xs font-medium text-red-900">
            {errorMsg}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#647084]">
            Gerencie os cursos publicados no site institucional.
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() =>
                setEditing({
                  categoria_id: categories[0]?.id || '',
                  nome: '',
                  tipo_formacao: 'Tecnólogo',
                  duracao: '2,5 anos',
                  descricao: '',
                  apresentacao: '',
                  modalidade_proposta: 'Presencial no Campus Betim (MG)',
                  turno_padrao: 'Noite',
                  areas_atuacao: [],
                  ativo: true,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#17274F] hover:bg-[#233B78] text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Novo curso
            </button>
          )}
        </div>

        {editing && (
          <form
            onSubmit={handleSave}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-[#17253B]">
              {editing.id ? 'Editar curso' : 'Cadastrar novo curso'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#17253B] mb-1">Nome</label>
                <input
                  type="text"
                  required
                  value={editing.nome || ''}
                  onChange={(e) => setEditing({ ...editing, nome: e.target.value })}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17253B] mb-1">Categoria</label>
                <select
                  value={editing.categoria_id || ''}
                  onChange={(e) => setEditing({ ...editing, categoria_id: e.target.value })}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17253B] mb-1">
                  Tipo de formação
                </label>
                <input
                  type="text"
                  value={editing.tipo_formacao || ''}
                  onChange={(e) => setEditing({ ...editing, tipo_formacao: e.target.value })}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17253B] mb-1">Duração</label>
                <input
                  type="text"
                  value={editing.duracao || ''}
                  onChange={(e) => setEditing({ ...editing, duracao: e.target.value })}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17253B] mb-1">Modalidade</label>
                <input
                  type="text"
                  value={editing.modalidade_proposta || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, modalidade_proposta: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17253B] mb-1">Turno</label>
                <input
                  type="text"
                  value={editing.turno_padrao || ''}
                  onChange={(e) => setEditing({ ...editing, turno_padrao: e.target.value })}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17253B] mb-1">
                Descrição resumida
              </label>
              <input
                type="text"
                required
                value={editing.descricao || ''}
                onChange={(e) => setEditing({ ...editing, descricao: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17253B] mb-1">
                Apresentação completa
              </label>
              <textarea
                rows={3}
                value={editing.apresentacao || ''}
                onChange={(e) => setEditing({ ...editing, apresentacao: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#17253B] mb-1">
                  Áreas de atuação (separadas por vírgula)
                </label>
                <input
                  type="text"
                  value={(editing.areas_atuacao || []).join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      areas_atuacao: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17253B] mb-1">
                  Imagem do curso
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded border border-slate-300 text-xs font-medium cursor-pointer hover:bg-[#F4F6FA]">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Enviando...' : 'Enviar imagem'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageUpload(f);
                      }}
                    />
                  </label>
                  {editing.imagem_url && (
                    <span className="text-xs text-emerald-700 truncate max-w-[180px]">
                      Imagem anexada
                    </span>
                  )}
                </div>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#17253B]">
              <input
                type="checkbox"
                checked={editing.ativo ?? true}
                onChange={(e) => setEditing({ ...editing, ativo: e.target.checked })}
              />
              Curso publicado no portal institucional
            </label>

            {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-md bg-[#233B78] text-white text-sm font-semibold hover:bg-[#17274F]"
              >
                {saving ? 'Salvando...' : 'Salvar curso'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-md border border-slate-300 text-sm text-[#17253B]"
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
                  <th className="px-4 py-3 font-semibold">Curso</th>
                  <th className="px-4 py-3 font-semibold">Categoria</th>
                  <th className="px-4 py-3 font-semibold">Formação</th>
                  <th className="px-4 py-3 font-semibold">Duração</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  {isAdmin && <th className="px-4 py-3 font-semibold text-right">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#647084]">
                      Carregando cursos...
                    </td>
                  </tr>
                ) : courses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#647084]">
                      Nenhum curso cadastrado.
                    </td>
                  </tr>
                ) : (
                  courses.map((course) => (
                    <tr key={course.id} className="hover:bg-[#F4F6FA]/50">
                      <td className="px-4 py-3 font-medium text-[#17253B]">{course.nome}</td>
                      <td className="px-4 py-3 text-[#647084]">
                        {course.categoria?.nome || '—'}
                      </td>
                      <td className="px-4 py-3 text-[#647084]">{course.tipo_formacao}</td>
                      <td className="px-4 py-3 text-[#647084] tabular-nums">{course.duracao}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-semibold ${
                            course.ativo ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {course.ativo ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => setEditing(course)}
                            className="text-xs font-medium text-[#233B78] hover:underline inline-flex items-center gap-1"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(course)}
                            className="text-xs font-medium text-[#647084] hover:text-[#17253B]"
                          >
                            {course.ativo ? 'Desativar' : 'Ativar'}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

/* ============================================================================
 * 2. DISCIPLINAS
 * ==========================================================================*/
export function AdminDisciplinesPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.perfil === 'administrador';
  const [items, setItems] = useState<Disciplina[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ codigo: '', nome: '', carga_horaria: 80, ementa: '' });
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    if (!supabase) {
      setFeedback('Serviço de banco de dados não configurado.');
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.from('disciplinas').select('*').order('codigo');
    if (error) {
      setFeedback(error.message);
    } else if (data) {
      setItems(data as Disciplina[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !isAdmin) return;
    setFeedback(null);
    const { error } = await supabase.from('disciplinas').insert({
      codigo: form.codigo.trim().toUpperCase(),
      nome: form.nome.trim(),
      carga_horaria: Number(form.carga_horaria) || 60,
      ementa: form.ementa.trim(),
      ativo: true,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setForm({ codigo: '', nome: '', carga_horaria: 80, ementa: '' });
    load();
  }

  async function handleDelete(id: string) {
    if (!supabase || !isAdmin) return;
    setFeedback(null);
    const { error } = await supabase.from('disciplinas').delete().eq('id', id);
    if (error) {
      setFeedback(error.message);
      return;
    }
    load();
  }

  return (
    <AdminLayout title="Disciplinas">
      <div className="space-y-6">
        {feedback && (
          <div className="bg-white border border-slate-200 rounded-md px-4 py-2.5 text-xs font-medium text-red-700">
            {feedback}
          </div>
        )}
        {isAdmin && (
          <form
            onSubmit={handleCreate}
            className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-[#17253B] mb-1">Código</label>
              <input
                type="text"
                required
                placeholder="Ex.: WEB-205"
                value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#17253B] mb-1">
                Nome da disciplina
              </label>
              <input
                type="text"
                required
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <div className="w-24">
                <label className="block text-xs font-semibold text-[#17253B] mb-1">CH (h)</label>
                <input
                  type="number"
                  min={20}
                  max={240}
                  value={form.carga_horaria}
                  onChange={(e) => setForm({ ...form, carga_horaria: Number(e.target.value) })}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="flex-1 px-4 py-2 rounded-md bg-[#17274F] text-white text-sm font-semibold hover:bg-[#233B78]"
              >
                Adicionar
              </button>
            </div>
          </form>
        )}

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
              <tr>
                <th className="px-4 py-3 font-semibold">Código</th>
                <th className="px-4 py-3 font-semibold">Nome</th>
                <th className="px-4 py-3 font-semibold">Carga horária</th>
                {isAdmin && <th className="px-4 py-3 font-semibold text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#647084]">
                    Carregando...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#647084]">
                    Nenhuma disciplina cadastrada.
                  </td>
                </tr>
              ) : (
                items.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 font-mono text-xs text-[#233B78]">{d.codigo}</td>
                    <td className="px-4 py-3 font-medium text-[#17253B]">{d.nome}</td>
                    <td className="px-4 py-3 tabular-nums text-[#647084]">{d.carga_horaria}h</td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(d.id)}
                          aria-label={`Excluir ${d.nome}`}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    )}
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
 * 3. GRADES CURRICULARES
 * ==========================================================================*/
export function AdminCurriculaPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.perfil === 'administrador';
  const [courses, setCourses] = useState<Curso[]>([]);
  const [disciplines, setDisciplines] = useState<Disciplina[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [grades, setGrades] = useState<
    Array<{ id: string; semestre: number; disciplina?: Disciplina }>
  >([]);
  const [newDiscId, setNewDiscId] = useState('');
  const [newSemester, setNewSemester] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function loadBase() {
    if (!supabase) {
      setFeedback('Serviço de banco de dados não configurado.');
      return;
    }
    const [cRes, dRes] = await Promise.all([
      supabase.from('cursos').select('id, nome').order('ordem'),
      supabase.from('disciplinas').select('*').eq('ativo', true).order('codigo'),
    ]);
    if (cRes.error || dRes.error) {
      setFeedback(cRes.error?.message || dRes.error?.message || 'Erro ao carregar dados.');
    }
    if (cRes.data?.length) {
      setCourses(cRes.data as Curso[]);
      setSelectedCourseId(cRes.data[0].id);
    }
    if (dRes.data?.length) {
      setDisciplines(dRes.data as Disciplina[]);
      setNewDiscId(dRes.data[0].id);
    }
  }

  async function loadGrades(courseId: string) {
    if (!supabase || !courseId) return;
    const { data, error } = await supabase
      .from('grades_curriculares')
      .select('id, semestre, disciplina:disciplinas(*)')
      .eq('curso_id', courseId)
      .order('semestre');
    if (error) {
      setFeedback(error.message);
      return;
    }
    if (data) setGrades(data as unknown as typeof grades);
  }

  useEffect(() => {
    loadBase();
  }, []);

  useEffect(() => {
    if (selectedCourseId) loadGrades(selectedCourseId);
  }, [selectedCourseId]);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !isAdmin || !selectedCourseId || !newDiscId) return;
    setFeedback(null);
    const { error } = await supabase.from('grades_curriculares').insert({
      curso_id: selectedCourseId,
      disciplina_id: newDiscId,
      semestre: newSemester,
      obrigatoria: true,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    loadGrades(selectedCourseId);
  }

  async function handleRemove(id: string) {
    if (!supabase || !isAdmin) return;
    setFeedback(null);
    const { error } = await supabase.from('grades_curriculares').delete().eq('id', id);
    if (error) {
      setFeedback(error.message);
      return;
    }
    loadGrades(selectedCourseId);
  }

  return (
    <AdminLayout title="Grades curriculares">
      <div className="space-y-6">
        {feedback && (
          <div className="bg-white border border-slate-200 rounded-md px-4 py-2.5 text-xs font-medium text-red-700">
            {feedback}
          </div>
        )}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[240px]">
            <label className="block text-xs font-semibold text-[#17253B] mb-1">
              Selecione o curso
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>

          {isAdmin && (
            <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#17253B] mb-1">
                  Disciplina
                </label>
                <select
                  value={newDiscId}
                  onChange={(e) => setNewDiscId(e.target.value)}
                  className="border border-slate-300 rounded-md px-3 py-2 text-sm"
                >
                  {disciplines.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.codigo} — {d.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#17253B] mb-1">Semestre</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={newSemester}
                  onChange={(e) => setNewSemester(Number(e.target.value))}
                  className="w-20 border border-slate-300 rounded-md px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-[#17274F] text-white text-sm font-semibold hover:bg-[#233B78]"
              >
                Vincular
              </button>
            </form>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
              <tr>
                <th className="px-4 py-3 font-semibold">Semestre</th>
                <th className="px-4 py-3 font-semibold">Código</th>
                <th className="px-4 py-3 font-semibold">Disciplina</th>
                <th className="px-4 py-3 font-semibold">CH</th>
                {isAdmin && <th className="px-4 py-3 font-semibold text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {grades.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#647084]">
                    Nenhuma disciplina vinculada a este curso.
                  </td>
                </tr>
              ) : (
                grades.map((g) => (
                  <tr key={g.id}>
                    <td className="px-4 py-3 tabular-nums font-medium">{g.semestre}º</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#233B78]">
                      {g.disciplina?.codigo}
                    </td>
                    <td className="px-4 py-3 text-[#17253B]">{g.disciplina?.nome}</td>
                    <td className="px-4 py-3 tabular-nums text-[#647084]">
                      {g.disciplina?.carga_horaria}h
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemove(g.id)}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Remover
                        </button>
                      </td>
                    )}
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
 * 4. NOTÍCIAS E EVENTOS
 * ==========================================================================*/
export function AdminNewsEventsPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.perfil === 'administrador';

  const [newsList, setNewsList] = useState<Noticia[]>([]);
  const [eventsList, setEventsList] = useState<Evento[]>([]);
  const [editingNews, setEditingNews] = useState<Partial<Noticia> | null>(null);
  const [editingEvent, setEditingEvent] = useState<Partial<Evento> | null>(null);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    if (!supabase) {
      setFeedback('Serviço de banco de dados não configurado.');
      return;
    }
    const [nRes, eRes] = await Promise.all([
      supabase.from('noticias').select('*').order('publicado_em', { ascending: false }),
      supabase.from('eventos').select('*').order('data_inicio', { ascending: true }),
    ]);
    if (nRes.error || eRes.error) {
      setFeedback(nRes.error?.message || eRes.error?.message || 'Erro ao carregar publicações.');
    }
    if (nRes.data) setNewsList(nRes.data as Noticia[]);
    if (eRes.data) setEventsList(eRes.data as Evento[]);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSaveNews(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !editingNews || !isAdmin || !editingNews.titulo?.trim()) return;
    setFeedback(null);
    const payload = {
      titulo: editingNews.titulo.trim(),
      slug: editingNews.slug?.trim() || slugify(editingNews.titulo),
      categoria: (editingNews.categoria || 'INOVAÇÃO').toUpperCase(),
      resumo: editingNews.resumo?.trim() || '',
      conteudo: editingNews.conteudo?.trim() || '',
      imagem_url: editingNews.imagem_url || null,
      publicado: editingNews.publicado ?? true,
      publicado_em: editingNews.publicado_em || new Date().toISOString(),
    };
    const { error } = editingNews.id
      ? await supabase.from('noticias').update(payload).eq('id', editingNews.id)
      : await supabase.from('noticias').insert(payload);

    if (error) {
      setFeedback(error.message);
      return;
    }
    setEditingNews(null);
    load();
  }

  async function handleSaveEvent(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !editingEvent || !isAdmin || !editingEvent.titulo?.trim()) return;
    setFeedback(null);
    const payload = {
      titulo: editingEvent.titulo.trim(),
      slug: editingEvent.slug?.trim() || slugify(editingEvent.titulo),
      categoria: (editingEvent.categoria || 'ACADÊMICO').toUpperCase(),
      descricao: editingEvent.descricao?.trim() || '',
      local: editingEvent.local?.trim() || 'Campus Betim — Minas Gerais',
      data_inicio: editingEvent.data_inicio || new Date().toISOString(),
      publicado: editingEvent.publicado ?? true,
    };
    const { error } = editingEvent.id
      ? await supabase.from('eventos').update(payload).eq('id', editingEvent.id)
      : await supabase.from('eventos').insert(payload);

    if (error) {
      setFeedback(error.message);
      return;
    }
    setEditingEvent(null);
    load();
  }

  return (
    <AdminLayout title="Notícias e eventos">
      <div className="space-y-8">
        {feedback && (
          <div className="bg-red-50 border border-red-200 rounded-md px-4 py-2.5 text-xs font-medium text-red-900">
            {feedback}
          </div>
        )}
        {/* Notícias */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#17253B]">Notícias institucionais</h2>
            {isAdmin && (
              <button
                type="button"
                onClick={() =>
                  setEditingNews({
                    categoria: 'INOVAÇÃO',
                    titulo: '',
                    resumo: '',
                    conteudo: '',
                    publicado: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#17274F] text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                Nova notícia
              </button>
            )}
          </div>

          {editingNews && (
            <form
              onSubmit={handleSaveNews}
              className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Título</label>
                  <input
                    type="text"
                    required
                    value={editingNews.titulo || ''}
                    onChange={(e) => setEditingNews({ ...editingNews, titulo: e.target.value })}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Categoria</label>
                  <input
                    type="text"
                    value={editingNews.categoria || ''}
                    onChange={(e) =>
                      setEditingNews({ ...editingNews, categoria: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Resumo</label>
                <input
                  type="text"
                  required
                  value={editingNews.resumo || ''}
                  onChange={(e) => setEditingNews({ ...editingNews, resumo: e.target.value })}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Conteúdo completo</label>
                <textarea
                  rows={4}
                  required
                  value={editingNews.conteudo || ''}
                  onChange={(e) => setEditingNews({ ...editingNews, conteudo: e.target.value })}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded border border-slate-300 text-xs font-medium cursor-pointer hover:bg-[#F4F6FA]">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Enviando...' : 'Anexar imagem'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploading(true);
                      const { url } = await uploadMediaFile(f, 'noticias');
                      setUploading(false);
                      if (url) setEditingNews((prev) => (prev ? { ...prev, imagem_url: url } : prev));
                    }}
                  />
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={editingNews.publicado ?? true}
                    onChange={(e) =>
                      setEditingNews({ ...editingNews, publicado: e.target.checked })
                    }
                  />
                  Publicada no portal
                </label>
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#233B78] text-white text-sm font-semibold"
                >
                  Salvar notícia
                </button>
                <button
                  type="button"
                  onClick={() => setEditingNews(null)}
                  className="px-4 py-2 rounded-md border border-slate-300 text-sm"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Título</th>
                  <th className="px-4 py-3 font-semibold">Categoria</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  {isAdmin && <th className="px-4 py-3 font-semibold text-right">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {newsList.map((n) => (
                  <tr key={n.id}>
                    <td className="px-4 py-3 font-medium text-[#17253B]">{n.titulo}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#52739E]">
                      {n.categoria}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {n.publicado ? 'Publicado' : 'Rascunho'}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right space-x-3">
                        <button
                          type="button"
                          onClick={() => setEditingNews(n)}
                          className="text-xs text-[#233B78] hover:underline"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!supabase) return;
                            setFeedback(null);
                            const { error } = await supabase.from('noticias').delete().eq('id', n.id);
                            if (error) {
                              setFeedback(error.message);
                              return;
                            }
                            load();
                          }}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Excluir
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Eventos */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#17253B]">Eventos acadêmicos</h2>
            {isAdmin && (
              <button
                type="button"
                onClick={() =>
                  setEditingEvent({
                    titulo: '',
                    categoria: 'ACADÊMICO',
                    descricao: '',
                    local: 'Campus Betim — Minas Gerais',
                    data_inicio: new Date().toISOString().slice(0, 16),
                    publicado: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#17274F] text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                Novo evento
              </button>
            )}
          </div>

          {editingEvent && (
            <form
              onSubmit={handleSaveEvent}
              className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Título</label>
                  <input
                    type="text"
                    required
                    value={editingEvent.titulo || ''}
                    onChange={(e) => setEditingEvent({ ...editingEvent, titulo: e.target.value })}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Local</label>
                  <input
                    type="text"
                    value={editingEvent.local || ''}
                    onChange={(e) => setEditingEvent({ ...editingEvent, local: e.target.value })}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Descrição</label>
                <textarea
                  rows={2}
                  required
                  value={editingEvent.descricao || ''}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, descricao: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#233B78] text-white text-sm font-semibold"
                >
                  Salvar evento
                </button>
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="px-4 py-2 rounded-md border border-slate-300 text-sm"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Evento</th>
                  <th className="px-4 py-3 font-semibold">Local</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  {isAdmin && <th className="px-4 py-3 font-semibold text-right">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {eventsList.map((evt) => (
                  <tr key={evt.id}>
                    <td className="px-4 py-3 font-medium text-[#17253B]">{evt.titulo}</td>
                    <td className="px-4 py-3 text-[#647084]">{evt.local}</td>
                    <td className="px-4 py-3 text-xs">
                      {evt.publicado ? 'Publicado' : 'Oculto'}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right space-x-3">
                        <button
                          type="button"
                          onClick={() => setEditingEvent(evt)}
                          className="text-xs text-[#233B78] hover:underline"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!supabase) return;
                            setFeedback(null);
                            const { error } = await supabase.from('eventos').delete().eq('id', evt.id);
                            if (error) {
                              setFeedback(error.message);
                              return;
                            }
                            load();
                          }}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Excluir
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
