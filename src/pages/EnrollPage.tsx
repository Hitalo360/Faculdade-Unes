import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { InstitutionalBanner } from '../components/InstitutionalBanner';
import { fetchCategories, fetchCourses, submitEnrollmentRequest } from '../services/institutionalService';
import type { CategoriaCurso, Curso } from '../types/database';

const SHIFT_OPTIONS: Array<'Manhã' | 'Tarde' | 'Noite'> = ['Manhã', 'Tarde', 'Noite'];

interface EnrollErrors {
  nome?: string;
  email?: string;
  telefone?: string;
  cursoId?: string;
}

export function EnrollPage() {
  const [searchParams] = useSearchParams();
  const preselectedCourseSlug = searchParams.get('curso') || '';

  const [categories, setCategories] = useState<CategoriaCurso[]>([]);
  const [courses, setCourses] = useState<Curso[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadCoursesError, setLoadCoursesError] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [modalidade, setModalidade] = useState('graduacao');
  const [cursoId, setCursoId] = useState('');
  const [turno, setTurno] = useState<'Manhã' | 'Tarde' | 'Noite'>('Noite');
  const [website, setWebsite] = useState(''); // honeypot
  const [errors, setErrors] = useState<EnrollErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedInfo, setCompletedInfo] = useState<{
    nome: string;
    cursoNome: string;
    modalidadeLabel: string;
    turno: string;
    persisted: boolean;
    message: string;
  } | null>(null);

  const modalityOptions = useMemo(() => {
    if (categories.length > 0) {
      return categories.map((c) => ({ slug: c.slug, label: c.nome }));
    }
    return [
      { slug: 'graduacao', label: 'Graduação' },
      { slug: 'pos-graduacao', label: 'Pós-graduação' },
      { slug: 'tecnico', label: 'Técnico' },
    ];
  }, [categories]);

  useEffect(() => {
    let active = true;
    setLoadingCourses(true);
    Promise.all([fetchCategories(), fetchCourses()])
      .then(([catRes, courseRes]) => {
        if (!active) return;
        setCategories(catRes.categories);
        setCourses(courseRes.courses);
        setLoadCoursesError(courseRes.error || catRes.error);

        if (preselectedCourseSlug) {
          const match = courseRes.courses.find((c) => c.slug === preselectedCourseSlug);
          if (match) {
            const catSlug = match.categoria_slug || match.categoria?.slug || 'graduacao';
            setModalidade(catSlug);
            setCursoId(match.id);
            return;
          }
        }

        const defaultCatSlug = catRes.categories[0]?.slug || 'graduacao';
        const firstInModality = courseRes.courses.find(
          (c) => (c.categoria_slug || c.categoria?.slug) === defaultCatSlug
        );
        setModalidade(defaultCatSlug);
        if (firstInModality) {
          setCursoId(firstInModality.id);
        }
      })
      .catch(() => {
        if (active) setLoadCoursesError('Não foi possível carregar os cursos disponíveis.');
      })
      .finally(() => {
        if (active) setLoadingCourses(false);
      });
    return () => {
      active = false;
    };
  }, [preselectedCourseSlug]);

  const coursesForModality = useMemo(() => {
    return courses.filter(
      (c) => (c.categoria_slug || c.categoria?.slug || '') === modalidade
    );
  }, [courses, modalidade]);

  function handleModalityChange(newModality: string) {
    setModalidade(newModality);
    const matching = courses.filter(
      (c) => (c.categoria_slug || c.categoria?.slug || '') === newModality
    );
    setCursoId(matching[0]?.id || '');
  }

  function validate(): boolean {
    const next: EnrollErrors = {};
    if (nome.trim().length < 3) {
      next.nome = 'Informe seu nome completo.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Informe um endereço de e-mail válido.';
    }
    const digits = telefone.replace(/\D/g, '');
    if (digits.length < 10) {
      next.telefone = 'Informe um telefone com DDD (ex.: 31 99999-0000).';
    }
    if (!cursoId) {
      next.cursoId = 'Selecione o curso de interesse.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    const selectedCourse = courses.find((c) => c.id === cursoId);
    const modalityLabel =
      modalityOptions.find((m) => m.slug === modalidade)?.label || 'Graduação';

    setSubmitting(true);
    try {
      const result = await submitEnrollmentRequest({
        nome_completo: nome,
        email,
        telefone,
        curso_id: cursoId,
        modalidade: modalityLabel,
        turno_preferencia: turno,
        website,
      });

      if (!result.ok) {
        setSubmitError(result.message);
        return;
      }

      setCompletedInfo({
        nome: nome.trim(),
        cursoNome: selectedCourse?.nome || 'Curso selecionado',
        modalidadeLabel: modalityLabel,
        turno,
        persisted: result.persisted,
        message: result.message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <SeoHead
        title="Inscreva-se"
        description="Formulário de interesse e processo seletivo demonstrativo da UNES Universidade em Betim, MG."
      />

      <InstitutionalBanner
        title="Inscreva-se na UNES"
        subtitle="Preencha os dados abaixo para registrar seu interesse em nossos cursos de tecnologia."
      />

      <section className="py-12 md:py-16 bg-[#F4F6FA]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          {completedInfo ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 sm:p-10 shadow-[0_6px_24px_rgba(16,28,57,0.05)] space-y-6">
              <div className="flex items-start gap-3.5">
                <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-2xl font-bold text-[#17253B]">
                    Solicitação registrada
                  </h2>
                  <p className="mt-1.5 text-sm text-[#647084] leading-relaxed">
                    {completedInfo.message}
                  </p>
                </div>
              </div>

              <div className="bg-[#F4F6FA] border border-slate-200 rounded-md p-5 space-y-2.5 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-[#647084]">Interessado(a)</span>
                  <span className="font-semibold text-[#17253B]">{completedInfo.nome}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#647084]">Modalidade</span>
                  <span className="font-semibold text-[#17253B]">
                    {completedInfo.modalidadeLabel}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#647084]">Curso selecionado</span>
                  <span className="font-semibold text-[#17253B] text-right">
                    {completedInfo.cursoNome}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#647084]">Turno de preferência</span>
                  <span className="font-semibold text-[#17253B]">{completedInfo.turno}</span>
                </div>
              </div>

              <p className="text-xs text-[#647084] leading-relaxed">
                Importante: o envio deste formulário não realiza matrícula automática e não concede
                acesso imediato ao portal acadêmico. Este ambiente pertence a um projeto acadêmico
                demonstrativo.
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCompletedInfo(null);
                    setNome('');
                    setEmail('');
                    setTelefone('');
                  }}
                  className="px-5 py-2.5 rounded-md bg-[#233B78] hover:bg-[#17274F] text-white text-sm font-semibold transition-colors"
                >
                  Fazer nova solicitação
                </button>
                <Link
                  to="/cursos"
                  className="px-5 py-2.5 rounded-md border border-slate-300 hover:border-[#233B78] text-[#17253B] text-sm font-medium transition-colors"
                >
                  Explorar outros cursos
                </Link>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200/90 rounded-lg p-7 sm:p-9 shadow-[0_6px_24px_rgba(16,28,57,0.05)]">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-[#17253B]">Ficha de inscrição</h2>
                <p className="mt-1.5 text-sm text-[#647084]">
                  Projeto acadêmico demonstrativo — não utilize dados pessoais reais ou documentos.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="enroll-website">Website</label>
                  <input
                    id="enroll-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="enroll-name"
                    className="block text-xs font-semibold text-[#17253B] mb-1.5"
                  >
                    Nome completo
                  </label>
                  <input
                    id="enroll-name"
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex.: Ana Clara Ferreira"
                    className="w-full bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15"
                  />
                  {errors.nome && <p className="mt-1 text-xs text-red-600">{errors.nome}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="enroll-email"
                      className="block text-xs font-semibold text-[#17253B] mb-1.5"
                    >
                      E-mail
                    </label>
                    <input
                      id="enroll-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="exemplo@dominio.com"
                      className="w-full bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15"
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                  </div>

                  <div>
                    <label
                      htmlFor="enroll-phone"
                      className="block text-xs font-semibold text-[#17253B] mb-1.5"
                    >
                      Telefone
                    </label>
                    <input
                      id="enroll-phone"
                      type="tel"
                      value={telefone}
                      onChange={(e) => setTelefone(e.target.value)}
                      placeholder="(31) 90000-0000"
                      className="w-full bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15"
                    />
                    {errors.telefone && (
                      <p className="mt-1 text-xs text-red-600">{errors.telefone}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="enroll-modality"
                      className="block text-xs font-semibold text-[#17253B] mb-1.5"
                    >
                      Modalidade de ensino
                    </label>
                    <select
                      id="enroll-modality"
                      value={modalidade}
                      onChange={(e) => handleModalityChange(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15"
                    >
                      {modalityOptions.map((opt) => (
                        <option key={opt.slug} value={opt.slug}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="enroll-shift"
                      className="block text-xs font-semibold text-[#17253B] mb-1.5"
                    >
                      Turno de preferência
                    </label>
                    <select
                      id="enroll-shift"
                      value={turno}
                      onChange={(e) =>
                        setTurno(e.target.value as 'Manhã' | 'Tarde' | 'Noite')
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15"
                    >
                      {SHIFT_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="enroll-course"
                    className="block text-xs font-semibold text-[#17253B] mb-1.5"
                  >
                    Curso de interesse
                  </label>
                  <select
                    id="enroll-course"
                    value={cursoId}
                    disabled={loadingCourses}
                    onChange={(e) => setCursoId(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15 disabled:bg-slate-50"
                  >
                    {loadingCourses ? (
                      <option value="">Carregando cursos disponíveis...</option>
                    ) : coursesForModality.length === 0 ? (
                      <option value="">Nenhum curso disponível nesta modalidade</option>
                    ) : (
                      coursesForModality.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.nome} ({course.tipo_formacao} • {course.duracao})
                        </option>
                      ))
                    )}
                  </select>
                  {errors.cursoId && (
                    <p className="mt-1 text-xs text-red-600">{errors.cursoId}</p>
                  )}
                </div>

                {(loadCoursesError || submitError) && (
                  <div
                    role="alert"
                    className="rounded-md p-3.5 bg-red-50 border border-red-200 text-red-900 text-xs sm:text-sm flex items-start gap-2.5"
                  >
                    <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                    <span>{submitError || loadCoursesError}</span>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-[11px] text-[#647084]">
                    Não solicitamos CPF ou documentos nesta etapa.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting || loadingCourses || Boolean(loadCoursesError)}
                    className="px-6 py-2.5 rounded-md bg-[#17274F] hover:bg-[#233B78] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                  >
                    {submitting ? 'Registrando...' : 'Enviar inscrição'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
