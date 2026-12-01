import { useEffect, useState } from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { InstitutionalBanner } from '../components/InstitutionalBanner';
import { NewsCard } from '../components/NewsCard';
import { fetchEvents, fetchNews } from '../services/institutionalService';
import type { Evento, Noticia } from '../types/database';

function formatEventDate(isoDate: string) {
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function NewsPage() {
  const [news, setNews] = useState<Noticia[]>([]);
  const [events, setEvents] = useState<Evento[]>([]);
  const [loading, setLoading] = useState(true);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [eventsError, setEventsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchNews(), fetchEvents()])
      .then(([newsRes, eventsRes]) => {
        if (!active) return;
        setNews(newsRes.news);
        setNewsError(newsRes.error);
        setEvents(eventsRes.events);
        setEventsError(eventsRes.error);
      })
      .catch(() => {
        if (active) {
          setNewsError('Não foi possível carregar as notícias no momento.');
          setEventsError('Não foi possível carregar os eventos no momento.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      <SeoHead
        title="Notícias e eventos"
        description="Acompanhe novidades, eventos acadêmicos e iniciativas da comunidade na UNES Universidade."
      />

      <InstitutionalBanner
        title="Notícias e eventos"
        subtitle="Inovação, comunidade e vida acadêmica."
      />

      <section className="py-12 md:py-16 bg-[#F4F6FA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-14">
          {/* Grade de notícias */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
              className="bg-white border border-red-200 rounded-lg p-10 text-center text-sm text-red-800"
            >
              {newsError}
            </div>
          ) : news.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-[#647084]">
              Nenhuma notícia publicada no momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {news.map((item) => (
                <NewsCard key={item.id} noticia={item} />
              ))}
            </div>
          )}

          {/* Agenda de eventos */}
          {!loading && (eventsError || events.length > 0) && (
            <div className="pt-8 border-t border-slate-200/80">
              <div className="mb-6">
                <p className="text-xs font-semibold tracking-[0.07em] uppercase text-[#52739E]">
                  CALENDÁRIO ACADÊMICO
                </p>
                <h2 className="mt-1.5 text-2xl font-bold text-[#17253B]">Próximos eventos</h2>
              </div>

              {eventsError ? (
                <div
                  role="alert"
                  className="bg-white border border-red-200 rounded-lg p-8 text-center text-sm text-red-800"
                >
                  {eventsError}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {events.map((evt) => (
                    <article
                      key={evt.id}
                      className="bg-white border border-slate-200/90 rounded-lg p-6 shadow-[0_2px_8px_rgba(16,28,57,0.03)] space-y-3"
                    >
                      <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#52739E]">
                        {evt.categoria}
                      </p>
                      <h3 className="text-lg font-bold text-[#17253B]">{evt.titulo}</h3>
                      <p className="text-sm text-[#647084] leading-relaxed">{evt.descricao}</p>
                      <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-[#17253B] font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#52739E]" />
                          {formatEventDate(evt.data_inicio)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#52739E]" />
                          {evt.local}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
