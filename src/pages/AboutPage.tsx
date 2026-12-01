import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { InstitutionalBanner } from '../components/InstitutionalBanner';
import { INSTITUTIONAL_PILLARS, UNES_IMAGES } from '../data/unesCatalog';

export function AboutPage() {
  return (
    <PublicLayout>
      <SeoHead
        title="A UNES"
        description="Conheça a história da UNES Universidade, nossa missão, visão, valores e estrutura em Betim, Minas Gerais."
      />

      <InstitutionalBanner
        title="Conheça a UNES"
        subtitle="Educação, inovação e compromisso com o futuro de Betim."
      />

      {/* Apresentação com fachada diurna */}
      <section className="bg-white py-14 md:py-16 border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="rounded-lg overflow-hidden shadow-[0_10px_28px_rgba(16,28,57,0.08)] border border-slate-200/80 aspect-[16/10] bg-slate-100">
                <img
                  src={UNES_IMAGES.dayFacade}
                  alt="Campus da UNES Universidade durante o dia"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#17253B] tracking-tight leading-snug">
                Uma universidade voltada à tecnologia
              </h2>
              <p className="text-base text-[#647084] leading-relaxed">
                A UNES é uma instituição fictícia concebida para formar profissionais capazes de
                criar soluções digitais e contribuir para o desenvolvimento regional.
              </p>
              <p className="text-base text-[#647084] leading-relaxed">
                Nossa proposta integra ensino, prática, pesquisa aplicada e colaboração com a
                comunidade de Betim e região metropolitana.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* História e Credibilidade */}
      <section className="bg-[#F4F6FA] py-14 md:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Sobre a UNES */}
            <article className="bg-white border border-slate-200/90 rounded-lg p-8 shadow-[0_2px_8px_rgba(16,28,57,0.03)] space-y-4">
              <p className="text-xs font-semibold tracking-[0.07em] uppercase text-[#52739E]">
                TRAJETÓRIA
              </p>
              <h3 className="text-xl font-bold text-[#17253B]">Sobre a UNES</h3>
              <p className="text-sm sm:text-[15px] text-[#647084] leading-relaxed">
                A UNES nasceu em Belo Horizonte, em 2008, a partir de uma ideia compartilhada por
                educadores e profissionais da tecnologia: preparar pessoas para participar das
                transformações que já estavam mudando o mundo do trabalho. Na época, a tecnologia da
                informação crescia rapidamente, mas ainda faltavam espaços que aproximassem o
                ensino das necessidades reais do setor.
              </p>
              <p className="text-sm sm:text-[15px] text-[#647084] leading-relaxed">
                O que começou como um projeto de formação voltado à informática e ao desenvolvimento
                de sistemas foi crescendo junto com a própria área de tecnologia. Com o tempo, a
                UNES ampliou sua atuação e se tornou uma faculdade dedicada à formação de
                profissionais de TI, acompanhando temas como programação, redes, segurança da
                informação, desenvolvimento web e inovação digital.
              </p>
              <p className="text-sm sm:text-[15px] text-[#647084] leading-relaxed">
                Ao longo dessa trajetória, construímos nossa identidade com base no compromisso com o
                conhecimento, na proximidade com os estudantes e na conexão entre teoria e prática.
                Acreditamos que uma formação de qualidade vai além de acompanhar as novidades: ela
                também desenvolve o raciocínio crítico, a criatividade, a ética e a capacidade de
                resolver problemas.
              </p>
            </article>

            {/* Credibilidade e confiança */}
            <article className="bg-white border border-slate-200/90 rounded-lg p-8 shadow-[0_2px_8px_rgba(16,28,57,0.03)] space-y-4">
              <p className="text-xs font-semibold tracking-[0.07em] uppercase text-[#52739E]">
                COMPROMISSO ACADÊMICO
              </p>
              <h3 className="text-xl font-bold text-[#17253B]">Credibilidade e confiança</h3>
              <p className="text-sm sm:text-[15px] text-[#647084] leading-relaxed">
                A confiança na UNES é construída no dia a dia, com relações transparentes, respeito
                aos estudantes e dedicação ao ensino. Valorizamos professores com experiência e
                compromisso, atividades que aproximam o aprendizado de situações reais e um ambiente
                em que cada estudante possa desenvolver suas habilidades e construir seus próprios
                caminhos.
              </p>
              <p className="text-sm sm:text-[15px] text-[#647084] leading-relaxed">
                Mais do que ensinar ferramentas, queremos formar pessoas preparadas para aprender
                continuamente e contribuir de maneira responsável com a sociedade. Em uma área que
                está sempre evoluindo, esse compromisso é parte essencial da nossa história.
              </p>
              <p className="text-sm sm:text-[15px] text-[#647084] leading-relaxed">
                Com raízes em Belo Horizonte e olhar voltado para o futuro, a UNES segue trabalhando
                para aproximar educação e tecnologia e ajudar seus estudantes a transformar interesse
                em conhecimento e conhecimento em novas oportunidades.
              </p>
            </article>
          </div>

          {/* 6 Pilares institucionais */}
          <div>
            <div className="mb-7">
              <p className="text-xs font-semibold tracking-[0.07em] uppercase text-[#52739E]">
                IDENTIDADE INSTITUCIONAL
              </p>
              <h2 className="mt-1.5 text-2xl font-bold text-[#17253B]">Pilares institucionais</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {INSTITUTIONAL_PILLARS.map((pillar) => (
                <article
                  key={pillar.titulo}
                  className="bg-white border border-slate-200/90 rounded-lg p-6 shadow-[0_2px_8px_rgba(16,28,57,0.03)]"
                >
                  <h3 className="text-base font-bold text-[#17253B]">{pillar.titulo}</h3>
                  <p className="mt-2 text-sm text-[#647084] leading-relaxed">{pillar.descricao}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
