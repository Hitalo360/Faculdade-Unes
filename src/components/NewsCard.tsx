import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { Noticia } from '../types/database';

interface NewsCardProps {
  noticia: Noticia;
  showReadMore?: boolean;
}

export function NewsCard({ noticia, showReadMore = true }: NewsCardProps) {
  return (
    <article className="bg-white border border-slate-200/90 rounded-lg overflow-hidden shadow-[0_2px_8px_rgba(16,28,57,0.03)] hover:shadow-[0_8px_22px_rgba(16,28,57,0.07)] transition-all duration-200 flex flex-col justify-between h-full">
      {noticia.imagem_url && (
        <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
          <img
            src={noticia.imagem_url}
            alt={noticia.titulo}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#52739E]">
            {noticia.categoria}
          </p>
          <h3 className="mt-2 text-lg font-bold text-[#17253B] leading-snug">
            {noticia.titulo}
          </h3>
          <p className="mt-2.5 text-sm text-[#647084] leading-relaxed">
            {noticia.resumo}
          </p>
        </div>

        {showReadMore && (
          <div className="mt-5 pt-1">
            <Link
              to={`/noticias/${noticia.slug}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#233B78] hover:text-[#101C39] transition-colors group"
            >
              Saiba mais
              <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}
