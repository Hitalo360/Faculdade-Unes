import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Code2,
  Cpu,
  GitBranch,
  Layers,
  LayoutGrid,
  Network,
  Router,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import type { Curso } from '../types/database';

function getCourseIcon(iconName: string) {
  const props = { className: 'w-5 h-5 text-[#52739E]', strokeWidth: 1.75 };
  switch (iconName) {
    case 'git-branch':
      return <GitBranch {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'layout-grid':
      return <LayoutGrid {...props} />;
    case 'network':
      return <Network {...props} />;
    case 'shield-check':
      return <ShieldCheck {...props} />;
    case 'code-2':
      return <Code2 {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'shield-alert':
      return <ShieldAlert {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'wrench':
      return <Wrench {...props} />;
    case 'terminal':
      return <Terminal {...props} />;
    case 'router':
      return <Router {...props} />;
    default:
      return <Cpu {...props} />;
  }
}

interface CourseCardProps {
  course: Curso;
}

export function CourseCard({ course }: CourseCardProps) {
  const categoryLabel = (course.categoria_nome || course.categoria?.nome || 'Curso').toUpperCase();

  return (
    <article className="bg-white border border-slate-200/90 rounded-lg p-6 shadow-[0_2px_8px_rgba(16,28,57,0.03)] hover:shadow-[0_8px_22px_rgba(16,28,57,0.07)] transition-all duration-200 flex flex-col justify-between h-full">
      <div>
        <div className="mb-3.5" aria-hidden="true">
          {getCourseIcon(course.icone)}
        </div>
        <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#52739E]">
          {categoryLabel}
        </p>
        <h2 className="mt-1.5 text-lg font-bold text-[#17253B] leading-snug">
          {course.nome}
        </h2>
        <p className="mt-2 text-xs font-semibold text-[#17253B]">
          {course.tipo_formacao} <span aria-hidden="true">•</span> {course.duracao}
        </p>
        <p className="mt-2.5 text-sm text-[#647084] leading-relaxed">
          {course.descricao}
        </p>
      </div>

      <div className="mt-5 pt-1">
        <Link
          to={`/cursos/${course.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#233B78] hover:text-[#101C39] transition-colors group"
        >
          Detalhes do curso
          <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}
