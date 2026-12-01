import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { UnesLogo } from './UnesLogo';

const NAV_ITEMS = [
  { label: 'Início', to: '/', end: true },
  { label: 'A UNES', to: '/a-unes', end: false },
  { label: 'Cursos', to: '/cursos', end: false },
  { label: 'Notícias', to: '/noticias', end: false },
  { label: 'Contato', to: '/contato', end: false },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-[0_1px_3px_rgba(16,28,57,0.04)]">
      {/* Faixa superior institucional */}
      <div className="bg-[#101C39] text-slate-200 text-[11px] sm:text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-4">
          <span className="font-medium tracking-[0.06em] uppercase whitespace-nowrap">
            BETIM • MINAS GERAIS
          </span>
          <span className="text-slate-300 hidden sm:inline whitespace-nowrap">
            Universidade de Tecnologia da Informação
          </span>
        </div>
      </div>

      {/* Cabeçalho principal */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[74px] flex items-center justify-between gap-6">
        <Link
          to="/"
          aria-label="UNES Universidade — Página inicial"
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#233B78] rounded-md"
        >
          <UnesLogo variant="dark" />
        </Link>

        {/* Navegação Desktop */}
        <nav
          aria-label="Navegação principal"
          className="hidden lg:flex items-center gap-7"
        >
          <ul className="flex items-center gap-6">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
                      isActive
                        ? 'text-[#17274F] font-semibold after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#17274F]'
                        : 'text-[#17253B]/80 hover:text-[#17274F]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/portal-academico"
              className="px-4 py-2 text-sm font-medium text-[#17274F] bg-white border border-[#233B78] rounded-md hover:bg-[#F4F6FA] transition-colors whitespace-nowrap"
            >
              Portal acadêmico
            </Link>
            <Link
              to="/inscreva-se"
              className="px-4 py-2 text-sm font-medium text-white bg-[#17274F] rounded-md hover:bg-[#233B78] transition-colors whitespace-nowrap"
            >
              Inscreva-se
            </Link>
          </div>
        </nav>

        {/* Botão Mobile */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
          className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-[#17274F] hover:bg-[#F4F6FA] transition-colors"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Menu Mobile */}
      {mobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Navegação móvel"
          className="lg:hidden border-t border-slate-200 bg-white px-4 sm:px-6 py-4 space-y-3"
        >
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#F4F6FA] text-[#17274F] font-semibold'
                        : 'text-[#17253B] hover:bg-[#F4F6FA]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row gap-2.5">
            <Link
              to="/portal-academico"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center px-4 py-2.5 text-sm font-medium text-[#17274F] bg-white border border-[#233B78] rounded-md hover:bg-[#F4F6FA] transition-colors"
            >
              Portal acadêmico
            </Link>
            <Link
              to="/inscreva-se"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center px-4 py-2.5 text-sm font-medium text-white bg-[#17274F] rounded-md hover:bg-[#233B78] transition-colors"
            >
              Inscreva-se
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
