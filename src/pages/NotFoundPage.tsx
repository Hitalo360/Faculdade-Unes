import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';

export function NotFoundPage() {
  return (
    <PublicLayout>
      <SeoHead
        title="Página não encontrada"
        description="A página solicitada não foi localizada no portal da UNES Universidade."
      />
      <section className="py-24 bg-[#F4F6FA]">
        <div className="max-w-xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#52739E]">
            ERRO 404
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#17253B]">
            Página não encontrada
          </h1>
          <p className="text-sm sm:text-base text-[#647084] leading-relaxed">
            O endereço informado não existe ou foi movido dentro do portal da UNES Universidade.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#17274F] hover:bg-[#233B78] text-white text-sm font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar ao início
            </Link>
            <Link
              to="/cursos"
              className="inline-flex items-center px-5 py-2.5 rounded-md bg-white border border-slate-300 hover:border-[#233B78] text-[#17253B] text-sm font-medium transition-colors"
            >
              Explorar cursos
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
