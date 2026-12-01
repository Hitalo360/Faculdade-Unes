import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, Layers, Terminal } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { NewsCard } from '../components/NewsCard';
import { UNES_IMAGES } from '../data/unesCatalog';
import { fetchNews } from '../services/institutionalService';
import type { Noticia } from '../types/database';

const MODALITIES_STRIP = [
  { num: '01', label: 'Graduação', to: '/cursos?modalidade=graduacao' },
  { num: '02', label: 'Pós-graduação', to: '/cursos?modalidade=pos-graduacao' },
  { num: '03', label: 'Formação técnica', to: '/cursos?modalidade=tecnico' },
  { num: '04', label: 'Aprendizagem prática', to: '/a-unes' },
];

const TEACHING_CARDS = [
  {
    title: 'Graduação',
    description: 'Construa uma base sólida e desenvolva competências para o mercado de TI.',
    to: '/cursos?modalidade=graduacao',
    icon: GraduationCap,
  },
  {
    title: 'Pós-graduação',
    description: 'Aprofunde seus conhecimentos e especialize-se em tecnologias emergentes.',
    to: '/cursos?modalidade=pos-graduacao',
    icon: Layers,
  },
  {
    title: 'Técnico',
    description: 'Aprenda na prática e prepare-se para ingressar no mercado de trabalho.',
    to: '/cursos?modalidade=tecnico',
    icon: Terminal,
  },
];

export function HomePage() {
  const [news, setNews] = useState<Noticia[]>([]);
  const [loadingNews, setLoadingNews] = useState(true);
  const [newsError, setNewsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchNews()
      .then((res) => {
        if (!active) return;
        setNews(res.news.slice(0, 3));
        setNewsError(res.error);
      })
      .catch(() => {
        if (active) setNewsError('Não foi possível carregar as notícias em destaque.');
      })
      .finally(() => {
        if (active) setLoadingNews(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      <SeoHead
        title="Início"
        description="UNES Universidade em Betim, Minas Gerais — Graduação, pós-graduação e formação técnica em Tecnologia da Informação."
      />

      {/* 6.1 Banner principal com fachada noturna */}
      <section className="relative bg-[#101C39] overflow-hidden">
        <div className="relative min-h-[470px] md:min-h-[540px] flex items-center">
          <img
            src={UNES_IMAGES.nightFacade}
            alt="Fachada noturna da UNES Universidade com estudantes na entrada do campus"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(16, 28, 57, 0.93) 0%, rgba(16, 28, 57, 0.80) 45%, rgba(16, 28, 57, 0.24) 100%)',
            }}
          />

          <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-24">
            <div className="max-w-xl">
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#E8B85E]">
                SEU FUTURO COMEÇA EM BETIM
              </p>
              <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
                Tecnologia que transforma o futuro.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-200 leading-relaxed max-w-lg">
                Aprenda, crie e inove em uma universidade dedicada ao universo da tecnologia da
                informação.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/cursos"
                  className="px-5 py-3 rounded-md bg-[#E8B85E] hover:bg-[#dfb04d] text-[#101C39] text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Encontre seu curso
                </Link>
                <Link
                  to="/a-unes"
                  className="px-5 py-3 rounded-md bg-transparent border border-white/65 hover:bg-white/10 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Conheça a UNES
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6.2 Faixa de modalidades */}
      <section aria-label="Modalidades e metodologia" className="bg-[#17274F] border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
            {MODALITIES_STRIP.map((item) => (
              <Link
                key={item.num}
                to={item.to}
                className="py-4 px-3 sm:px-5 text-center text-xs sm:text-sm font-medium text-slate-100 hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5"
              >
                <span className="tabular-nums text-[#E8B85E] font-semibold">{item.num}</span>
                <span className="text-white/50">/</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6.3 Modalidades de ensino */}
      <section className="bg-[#F4F6FA] py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold tracking-[0.07em] uppercase text-[#52739E]">
            ESCOLHA SEU CAMINHO
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#17253B] tracking-tight">
            Conhecimento para cada etapa da sua carreira
          </h2>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {TEACHING_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.title}
                  className="bg-white border border-slate-200/90 rounded-lg p-7 shadow-[0_2px_8px_rgba(16,28,57,0.03)] hover:shadow-[0_8px_22px_rgba(16,28,57,0.07)] transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 rounded-md bg-[#F4F6FA] flex items-center justify-center text-[#233B78] mb-5">
                      <Icon className="w-5 h-5" strokeWidth={1.8} />
                    </div>
                    <h3 className="text-lg font-bold text-[#17253B]">{card.title}</h3>
                    <p className="mt-2.5 text-sm text-[#647084] leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                  <div className="mt-6">
                    <Link
                      to={card.to}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#233B78] hover:text-[#101C39] transition-colors group"
                    >
                      Conhecer cursos
                      <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6.4 Apresentação institucional */}
      <section className="bg-white py-16 md:py-20 border-y border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="rounded-lg overflow-hidden shadow-[0_10px_28px_rgba(16,28,57,0.08)] border border-slate-200/80 aspect-[16/10] bg-slate-100">
                <img
                  src={UNES_IMAGES.dayFacade}
                  alt="Fachada diurna da UNES Universidade em Betim"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="text-xs font-semibold tracking-[0.07em] uppercase text-[#52739E]">
                NOSSA UNIVERSIDADE
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#17253B] tracking-tight leading-snug">
                Uma nova perspectiva para aprender tecnologia
              </h2>
              <p className="mt-4 text-base text-[#647084] leading-relaxed">
                Em Betim, a UNES propõe uma formação conectada à realidade profissional, com
                laboratórios, projetos integradores e desenvolvimento de competências técnicas e
                humanas.
              </p>
              <div className="mt-7">
                <Link
                  to="/a-unes"
                  className="inline-flex items-center justify-center px-5 py-3 rounded-md bg-[#233B78] hover:bg-[#17274F] text-white text-sm font-semibold transition-colors"
                >
                  Conheça nossa proposta
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6.5 UNES em destaque */}
      <section className="bg-[#F4F6FA] py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#17253B] tracking-tight">
              UNES em destaque
            </h2>
            <Link
              to="/noticias"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#233B78] hover:text-[#101C39] transition-colors"
            >
              Ver todas as notícias
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingNews ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-lg p-6 h-56 animate-pulse"
                />
              ))}
            </div>
          ) : newsError ? (
            <div
              role="alert"
              className="mt-8 bg-white border border-red-200 rounded-lg p-8 text-center text-sm text-red-800"
            >
              {newsError}
            </div>
          ) : news.length === 0 ? (
            <div className="mt-8 bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-[#647084]">
              Nenhuma publicação em destaque disponível no momento.
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {news.map((item) => (
                <NewsCard key={item.id} noticia={item} />
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
