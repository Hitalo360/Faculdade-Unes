import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { InstitutionalBanner } from '../components/InstitutionalBanner';
import { CourseCard } from '../components/CourseCard';
import { fetchCategories, fetchCourses } from '../services/institutionalService';
import type { CategoriaCurso, Curso } from '../types/database';

export function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialModality = searchParams.get('modalidade') || 'todos';

  const [categories, setCategories] = useState<CategoriaCurso[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>(initialModality);
  const [query, setQuery] = useState('');
  const [courses, setCourses] = useState<Curso[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const filterOptions = useMemo(() => {
    if (categories.length === 0) {
      return [
        { slug: 'todos', label: 'Todos' },
        { slug: 'graduacao', label: 'Graduação' },
        { slug: 'pos-graduacao', label: 'Pós-graduação' },
        { slug: 'tecnico', label: 'Técnico' },
      ];
    }
    return [
      { slug: 'todos', label: 'Todos' },
      ...categories.map((cat) => ({ slug: cat.slug, label: cat.nome })),
    ];
  }, [categories]);

  useEffect(() => {
    const param = searchParams.get('modalidade');
    if (param && filterOptions.some((f) => f.slug === param)) {
      setSelectedFilter(param);
    } else if (!param) {
      setSelectedFilter('todos');
    }
  }, [searchParams, filterOptions]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchCategories(), fetchCourses()])
      .then(([catRes, courseRes]) => {
        if (!active) return;
        setCategories(catRes.categories);
        setCourses(courseRes.courses);
        setLoadError(courseRes.error || catRes.error);
      })
      .catch(() => {
        if (active) setLoadError('Não foi possível carregar os cursos no momento.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleSelectFilter(slug: string) {
    setSelectedFilter(slug);
    if (slug === 'todos') {
      setSearchParams({});
    } else {
      setSearchParams({ modalidade: slug });
    }
  }

  const filteredCourses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return courses.filter((course) => {
      const catSlug = course.categoria_slug || course.categoria?.slug || '';
      const matchesFilter = selectedFilter === 'todos' || catSlug === selectedFilter;
      if (!matchesFilter) return false;

      if (!normalizedQuery) return true;
      const searchable = [
        course.nome,
        course.descricao,
        course.tipo_formacao,
        course.categoria_nome || course.categoria?.nome || '',
        ...course.areas_atuacao,
        ...course.competencias,
      ]
        .join(' ')
        .toLowerCase();

      return searchable.includes(normalizedQuery);
    });
  }, [courses, selectedFilter, query]);

  return (
    <PublicLayout>
      <SeoHead
        title="Cursos"
        description="Explore cursos de graduação, pós-graduação e formação técnica em Tecnologia da Informação na UNES Universidade."
      />

      <InstitutionalBanner
        title="Encontre seu próximo desafio"
        subtitle="Graduação, especialização e formação técnica em TI."
      />

      <section className="py-12 md:py-14 bg-[#F4F6FA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          {/* Pesquisa e filtros */}
          <div className="space-y-4 mb-9">
            <div>
              <label
                htmlFor="course-search"
                className="block text-xs font-semibold text-[#17253B] mb-2"
              >
                Pesquisar cursos
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#647084] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="course-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ex.: programação, redes, inteligência artificial"
                  className="w-full bg-white border border-slate-200 rounded-md pl-10 pr-10 py-2.5 text-sm text-[#17253B] placeholder:text-slate-400 focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Limpar pesquisa"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#17253B]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filtrar por modalidade">
              {filterOptions.map((option) => {
                const isActive = selectedFilter === option.slug;
                return (
                  <button
                    key={option.slug}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectFilter(option.slug)}
                    className={`px-4 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#17274F] text-white'
                        : 'bg-white border border-slate-200 text-[#17253B] hover:border-[#233B78]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid de cursos */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-lg p-6 h-56 animate-pulse"
                />
              ))}
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="bg-white border border-red-200 rounded-lg p-10 text-center space-y-2"
            >
              <p className="text-base font-semibold text-red-900">
                Não foi possível carregar o catálogo de cursos
              </p>
              <p className="text-sm text-red-700">{loadError}</p>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
              <p className="text-base font-semibold text-[#17253B]">
                Nenhum curso encontrado com os filtros selecionados.
              </p>
              <p className="text-sm text-[#647084]">
                Tente buscar por outro termo ou limpar os filtros aplicados.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  handleSelectFilter('todos');
                }}
                className="mt-2 inline-flex items-center px-4 py-2 rounded-md bg-[#233B78] text-white text-sm font-medium hover:bg-[#17274F] transition-colors"
              >
                Exibir todos os cursos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
