import { Link } from 'react-router-dom';
import { UnesLogo } from './UnesLogo';

export function Footer() {
  return (
    <footer className="bg-[#101C39] text-slate-300 mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12">
          {/* Coluna 1: Identidade */}
          <div className="md:col-span-6 space-y-4">
            <Link to="/" className="inline-block" aria-label="UNES Universidade — Voltar ao início">
              <UnesLogo variant="light" />
            </Link>
            <p className="text-sm text-slate-300 max-w-xs leading-relaxed">
              Tecnologia que transforma o futuro.
            </p>
            <p className="text-xs text-slate-400">
              Betim, Minas Gerais • Brasil
            </p>
          </div>

          {/* Coluna 2: Explore */}
          <div className="md:col-span-3 space-y-3.5">
            <h2 className="text-sm font-semibold text-white">Explore</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/a-unes" className="text-slate-300 hover:text-white transition-colors">
                  Sobre a UNES
                </Link>
              </li>
              <li>
                <Link to="/cursos" className="text-slate-300 hover:text-white transition-colors">
                  Nossos cursos
                </Link>
              </li>
              <li>
                <Link to="/inscreva-se" className="text-slate-300 hover:text-white transition-colors">
                  Processo seletivo
                </Link>
              </li>
            </ul>
          </div>

          {/* Coluna 3: Comunidade acadêmica */}
          <div className="md:col-span-3 space-y-3.5">
            <h2 className="text-sm font-semibold text-white">Comunidade acadêmica</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/portal-academico?perfil=aluno"
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Área do aluno
                </Link>
              </li>
              <li>
                <Link
                  to="/portal-academico?perfil=professor"
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Área do professor
                </Link>
              </li>
              <li>
                <Link to="/contato" className="text-slate-300 hover:text-white transition-colors">
                  Atendimento
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15 pt-6">
          <p className="text-xs text-slate-400">
            © 2026 UNES Universidade — Projeto acadêmico fictício. Conteúdo demonstrativo.
          </p>
        </div>
      </div>
    </footer>
  );
}
