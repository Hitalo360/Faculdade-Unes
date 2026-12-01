import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types/database';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-lg px-8 py-6 text-center shadow-xs">
          <div className="w-7 h-7 border-2 border-[#233B78] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-sm font-medium text-[#17253B]">
            Verificando credenciais acadêmicas...
          </p>
        </div>
      </div>
    );
  }

  if (!user || !profile || !profile.ativo) {
    return <Navigate to="/portal-academico" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(profile.perfil)) {
    const redirectTarget =
      profile.perfil === 'administrador' || profile.perfil === 'secretaria'
        ? '/admin'
        : profile.perfil === 'professor'
          ? '/professor'
          : '/aluno';

    return <Navigate to={redirectTarget} replace />;
  }

  return <>{children}</>;
}
