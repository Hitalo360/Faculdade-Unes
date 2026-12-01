import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { fetchNewsBySlug } from '../services/institutionalService';
import type { Noticia } from '../types/database';

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso));
}

export function NewsDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [noticia, setNoticia] = useState<Noticia | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setLoadError(null);
    fetchNewsBySlug(slug)
      .then((res) => {
        if (!active) return;
        setNoticia(res.noticia);
        setLoadError(res.error);
      })
      .catch(() => {
        if (active) setLoadError('Não foi possível carregar a publicação solicitada.');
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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
          <div className="h-56 bg-white border border-slate-200 rounded-lg animate-pulse" />
        </div>
      </PublicLayout>
    );
  }

  if (loadError) {
    return (
      <PublicLayout>
        <SeoHead title="Erro ao carregar publicação" description="Publicação indisponível no momento." />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#17253B]">Erro ao carregar publicação</h1>
          <p className="text-sm text-red-700">{loadError}</p>
          <Link
            to="/noticias"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#233B78] text-white text-sm font-medium hover:bg-[#17274F]"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para Notícias e eventos
          </Link>
        </div>
      </PublicLayout>
    );
  }

  if (!noticia) {
    return (
      <PublicLayout>
        <SeoHead title="Notícia não encontrada" description="Publicação não localizada." />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#17253B]">Publicação não encontrada</h1>
          <p className="text-sm text-[#647084]">
            A notícia solicitada não está disponível ou foi arquivada.
          </p>
          <Link
            to="/noticias"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#233B78] text-white text-sm font-medium hover:bg-[#17274F]"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para Notícias e eventos
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const paragraphs = noticia.conteudo
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <PublicLayout>
      <SeoHead title={noticia.titulo} description={noticia.resumo} />

      <section className="bg-[#17274F] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
          <Link
            to="/noticias"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para Notícias e eventos
          </Link>
          <p className="mt-5 text-xs font-semibold tracking-[0.08em] uppercase text-[#E8B85E]">
            {noticia.categoria}
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-white tracking-tight">
            {noticia.titulo}
          </h1>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-[#E8B85E]" />
            <time dateTime={noticia.publicado_em}>{formatDate(noticia.publicado_em)}</time>
          </div>
        </div>
      </section>

      <article className="py-12 md:py-16 bg-[#F4F6FA]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-[0_2px_8px_rgba(16,28,57,0.03)]">
            {noticia.imagem_url && (
              <div className="aspect-[16/9] bg-slate-100">
                <img
                  src={noticia.imagem_url}
                  alt={noticia.titulo}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-7 sm:p-10 space-y-5">
              <p className="text-base sm:text-lg font-medium text-[#17253B] leading-relaxed">
                {noticia.resumo}
              </p>
              <hr className="border-slate-200" />
              <div className="space-y-4 text-sm sm:text-base text-[#647084] leading-relaxed">
                {paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </article>
    </PublicLayout>
  );
}
