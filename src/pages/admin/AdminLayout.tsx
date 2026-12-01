import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  FileSpreadsheet,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { UnesLogo } from '../../components/UnesLogo';
import { useAuth } from '../../contexts/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, adminOnly: false },
  { to: '/admin/cursos', label: 'Cursos', icon: GraduationCap, end: false, adminOnly: false },
  { to: '/admin/disciplinas', label: 'Disciplinas', icon: BookOpen, end: false, adminOnly: false },
  { to: '/admin/grades', label: 'Grades curriculares', icon: FileSpreadsheet, end: false, adminOnly: false },
  { to: '/admin/noticias', label: 'Notícias e eventos', icon: CalendarDays, end: false, adminOnly: false },
  { to: '/admin/inscricoes', label: 'Inscrições', icon: ClipboardList, end: false, adminOnly: false },
  { to: '/admin/mensagens', label: 'Mensagens', icon: Inbox, end: false, adminOnly: false },
  { to: '/admin/alunos', label: 'Alunos', icon: Users, end: false, adminOnly: false },
  { to: '/admin/professores', label: 'Professores', icon: UserCheck, end: false, adminOnly: false },
  { to: '/admin/turmas', label: 'Turmas', icon: BookOpen, end: false, adminOnly: false },
  { to: '/admin/matriculas', label: 'Matrículas', icon: ClipboardList, end: false, adminOnly: false },
  { to: '/admin/usuarios', label: 'Usuários', icon: ShieldCheck, end: false, adminOnly: true },
  { to: '/admin/configuracoes', label: 'Configurações', icon: Settings, end: false, adminOnly: false },
];

export function AdminLayout({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = profile?.perfil === 'administrador';
  const visibleItems = ADMIN_NAV.filter((item) => !item.adminOnly || isAdmin);

  async function handleSignOut() {
    await signOut();
    navigate('/portal-academico', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#17253B] flex">
      {/* Backdrop mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#101C39]/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#101C39] text-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <Link to="/admin" aria-label="UNES Administração">
            <UnesLogo variant="light" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Menu administrativo">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#233B78] text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-white truncate">
              {profile?.nome_completo || 'Usuário'}
            </p>
            <p className="text-slate-400 capitalize">
              {profile?.perfil === 'secretaria' ? 'Secretaria acadêmica' : profile?.perfil}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="flex-1 text-center py-2 px-2.5 rounded border border-white/20 text-xs text-slate-200 hover:bg-white/10 transition-colors"
            >
              Site público
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menu lateral"
              className="lg:hidden p-2 rounded-md text-[#17253B] hover:bg-[#F4F6FA]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-[#17253B] truncate">{title}</h1>
          </div>

          <span className="hidden sm:inline text-xs font-medium text-[#647084]">
            Gestão Institucional UNES
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
