import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, Clock, GraduationCap, MapPin } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { CourseCard } from '../components/CourseCard';
import { fetchCourseBySlug, fetchCourses } from '../services/institutionalService';
import type { Curso } from '../types/database';

export function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [course, setCourse] = useState<Curso | null>(null);
  const [related, setRelated] = useState<Curso[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setLoadError(null);

    Promise.all([fetchCourseBySlug(slug), fetchCourses()])
      .then(([foundRes, allRes]) => {
        if (!active) return;
        setCourse(foundRes.course);
        setLoadError(foundRes.error);
        if (foundRes.course) {
          const found = foundRes.course;
          const sameCat = allRes.courses.filter(
            (c) =>
              c.slug !== found.slug &&
              (c.categoria_slug === found.categoria_slug || c.categoria_id === found.categoria_id)
          );
          const others = allRes.courses.filter((c) => c.slug !== found.slug);
          setRelated((sameCat.length >= 3 ? sameCat : others).slice(0, 3));
        }
      })
      .catch(() => {
        if (active) setLoadError('Não foi possível carregar os detalhes do curso.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <PublicLayout>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="h-44 bg-white border border-slate-200 rounded-lg animate-pulse" />
        </div>
      </PublicLayout>
    );
  }

  if (loadError) {
    return (
      <PublicLayout>
        <SeoHead title="Erro ao carregar curso" description="Não foi possível carregar o curso." />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#17253B]">Erro ao carregar curso</h1>
          <p className="text-sm text-red-700">{loadError}</p>
          <Link
            to="/cursos"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#233B78] text-white text-sm font-medium hover:bg-[#17274F]"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para todos os cursos
          </Link>
        </div>
      </PublicLayout>
    );
  }

  if (!course) {
    return (
      <PublicLayout>
        <SeoHead title="Curso não encontrado" description="O curso solicitado não está disponível." />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#17253B]">Curso não encontrado</h1>
          <p className="text-sm text-[#647084]">
            O curso solicitado não foi localizado ou não está ativo no catálogo atual.
          </p>
          <Link
            to="/cursos"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#233B78] text-white text-sm font-medium hover:bg-[#17274F]"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para todos os cursos
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const categoryLabel = course.categoria_nome || course.categoria?.nome || 'Formação';
  const gradesBySemester = (course.grades || []).reduce<Record<number, NonNullable<Curso['grades']>>>(
    (acc, item) => {
      const sem = item.semestre || 1;
      if (!acc[sem]) acc[sem] = [];
      acc[sem].push(item);
      return acc;
    },
    {}
  );

  return (
    <PublicLayout>
      <SeoHead title={course.nome} description={course.descricao} />

      {/* Banner do curso */}
      <section className="bg-[#17274F] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-14">
          <Link
            to="/cursos"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para Cursos
          </Link>

          <div className="mt-5 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#E8B85E]">
                {categoryLabel}
              </p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
                {course.nome}
              </h1>
              <p className="mt-3 text-base text-slate-200 leading-relaxed">{course.descricao}</p>

              <div className="mt-5 flex flex-wrap items-center gap-5 text-xs sm:text-sm text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-[#E8B85E]" />
                  {course.tipo_formacao}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#E8B85E]" />
                  Duração proposta: {course.duracao}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#E8B85E]" />
                  Betim, MG
                </span>
              </div>
            </div>

            <div className="shrink-0">
              <Link
                to={`/inscreva-se?curso=${encodeURIComponent(course.slug)}`}
                className="inline-flex items-center justify-center px-6 py-3 rounded-md bg-[#E8B85E] hover:bg-[#dfb04d] text-[#101C39] text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Inscrever-se neste curso
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Conteúdo detalhado */}
      <section className="py-12 md:py-16 bg-[#F4F6FA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Coluna principal */}
          <div className="lg:col-span-8 space-y-8">
            <article className="bg-white border border-slate-200 rounded-lg p-7 space-y-4">
              <h2 className="text-xl font-bold text-[#17253B]">Apresentação</h2>
              <p className="text-sm sm:text-[15px] text-[#647084] leading-relaxed">
                {course.apresentacao}
              </p>
            </article>

            <article className="bg-white border border-slate-200 rounded-lg p-7 space-y-4">
              <h2 className="text-xl font-bold text-[#17253B]">Objetivos da formação</h2>
              <ul className="space-y-2.5 text-sm sm:text-[15px] text-[#647084]">
                {course.objetivos.map((obj) => (
                  <li key={obj} className="flex items-start gap-2.5">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#233B78] shrink-0" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </article>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <article className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
                <h2 className="text-lg font-bold text-[#17253B]">Perfil profissional</h2>
                <p className="text-sm text-[#647084] leading-relaxed">
                  {course.perfil_profissional}
                </p>
              </article>

              <article className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
                <h2 className="text-lg font-bold text-[#17253B]">Mercado de trabalho</h2>
                <p className="text-sm text-[#647084] leading-relaxed">{course.mercado_trabalho}</p>
              </article>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <article className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
                <h2 className="text-lg font-bold text-[#17253B]">Áreas de atuação</h2>
                <ul className="space-y-2 text-sm text-[#647084]">
                  {course.areas_atuacao.map((area) => (
                    <li key={area} className="flex items-start gap-2">
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#52739E] shrink-0" />
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
                <h2 className="text-lg font-bold text-[#17253B]">Competências desenvolvidas</h2>
                <ul className="space-y-2 text-sm text-[#647084]">
                  {course.competencias.map((comp) => (
                    <li key={comp} className="flex items-start gap-2">
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#52739E] shrink-0" />
                      <span>{comp}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>

            {/* Grade curricular demonstrativa */}
            <article className="bg-white border border-slate-200 rounded-lg p-7 space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#17253B]">Grade curricular demonstrativa</h2>
                <p className="mt-1 text-xs text-[#647084]">
                  Proposta demonstrativa de componentes curriculares para fins acadêmicos deste portal.
                </p>
              </div>

              {Object.keys(gradesBySemester).length === 0 ? (
                <p className="text-sm text-[#647084]">
                  Matriz curricular demonstrativa em atualização pela coordenação acadêmica.
                </p>
              ) : (
                <div className="space-y-5">
                  {Object.entries(gradesBySemester)
                    .sort(([a], [b]) => Number(a) - Number(b))
                    .map(([semestre, items]) => (
                      <div key={semestre} className="border border-slate-200 rounded-md overflow-hidden">
                        <div className="bg-[#F4F6FA] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#17274F]">
                          {semestre}º Módulo / Semestre
                        </div>
                        <div className="divide-y divide-slate-100">
                          {items.map((item) => (
                            <div
                              key={item.id}
                              className="px-4 py-3 flex items-center justify-between gap-4 text-sm"
                            >
                              <div>
                                <span className="font-mono text-xs text-[#52739E] mr-2.5">
                                  {item.disciplina?.codigo || 'DISC'}
                                </span>
                                <span className="font-medium text-[#17253B]">
                                  {item.disciplina?.nome || 'Disciplina'}
                                </span>
                              </div>
                              <span className="tabular-nums text-xs text-[#647084] whitespace-nowrap">
                                {item.disciplina?.carga_horaria || 60}h
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </article>

            {/* Perguntas frequentes */}
            {course.faqs.length > 0 && (
              <article className="bg-white border border-slate-200 rounded-lg p-7 space-y-4">
                <h2 className="text-xl font-bold text-[#17253B]">Perguntas frequentes</h2>
                <div className="divide-y divide-slate-200">
                  {course.faqs.map((faq, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div key={faq.pergunta} className="py-3.5 first:pt-1 last:pb-1">
                        <button
                          type="button"
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          aria-expanded={isOpen}
                          className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#17253B] hover:text-[#233B78]"
                        >
                          <span>{faq.pergunta}</span>
                          <ChevronDown
                            className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <p className="mt-2.5 text-sm text-[#647084] leading-relaxed">
                            {faq.resposta}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </article>
            )}
          </div>

          {/* Barra lateral de informações */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5 sticky top-28">
              <h2 className="text-lg font-bold text-[#17253B]">Informações do curso</h2>
              <dl className="space-y-3.5 text-sm divide-y divide-slate-100">
                <div className="pt-1">
                  <dt className="text-xs font-medium text-[#647084]">Categoria</dt>
                  <dd className="mt-0.5 font-semibold text-[#17253B]">{categoryLabel}</dd>
                </div>
                <div className="pt-3">
                  <dt className="text-xs font-medium text-[#647084]">Tipo de formação</dt>
                  <dd className="mt-0.5 font-semibold text-[#17253B]">{course.tipo_formacao}</dd>
                </div>
                <div className="pt-3">
                  <dt className="text-xs font-medium text-[#647084]">Duração estimada</dt>
                  <dd className="mt-0.5 font-semibold text-[#17253B]">{course.duracao}</dd>
                </div>
                <div className="pt-3">
                  <dt className="text-xs font-medium text-[#647084]">Modalidade proposta</dt>
                  <dd className="mt-0.5 text-[#17253B] leading-relaxed">
                    {course.modalidade_proposta}
                  </dd>
                </div>
                <div className="pt-3">
                  <dt className="text-xs font-medium text-[#647084]">Turnos previstos</dt>
                  <dd className="mt-0.5 font-semibold text-[#17253B]">{course.turno_padrao}</dd>
                </div>
              </dl>

              <div className="pt-2 space-y-2.5">
                <Link
                  to={`/inscreva-se?curso=${encodeURIComponent(course.slug)}`}
                  className="block w-full text-center px-5 py-3 rounded-md bg-[#233B78] hover:bg-[#17274F] text-white text-sm font-semibold transition-colors"
                >
                  Inscrever-se neste curso
                </Link>
                <Link
                  to="/contato"
                  className="block w-full text-center px-5 py-2.5 rounded-md border border-slate-200 hover:border-[#233B78] text-[#17253B] text-sm font-medium transition-colors"
                >
                  Tirar dúvidas sobre o curso
                </Link>
              </div>

              <p className="text-[11px] text-[#647084] leading-relaxed">
                Conteúdo institucional demonstrativo. A UNES é uma instituição fictícia para fins
                educacionais.
              </p>
            </div>
          </aside>
        </div>

        {/* Cursos relacionados */}
        {related.length > 0 && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-14 pt-12 border-t border-slate-200">
            <h2 className="text-2xl font-bold text-[#17253B]">Cursos relacionados</h2>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => (
                <CourseCard key={item.id} course={item} />
              ))}
            </div>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
