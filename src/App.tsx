import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

// Páginas públicas institucionais
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { NewsPage } from './pages/NewsPage';
import { NewsDetailPage } from './pages/NewsDetailPage';
import { ContactPage } from './pages/ContactPage';
import { EnrollPage } from './pages/EnrollPage';
import { AcademicPortalLoginPage } from './pages/AcademicPortalLoginPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Painel administrativo
import { AdminDashboard } from './pages/admin/AdminDashboard';
import {
  AdminCoursesPage,
  AdminCurriculaPage,
  AdminDisciplinesPage,
  AdminNewsEventsPage,
} from './pages/admin/AdminCoursesNews';
import {
  AdminClassesPage,
  AdminMatriculationsPage,
  AdminProfessorsPage,
  AdminStudentsPage,
} from './pages/admin/AdminAcademicOps';
import {
  AdminEnrollmentsPage,
  AdminMessagesPage,
  AdminSettingsPage,
  AdminUsersPage,
} from './pages/admin/AdminCRMUsers';

// Portais acadêmicos
import { StudentPortalPage } from './pages/student/StudentPortalPage';
import { ProfessorPortalPage } from './pages/professor/ProfessorPortalPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Portal Institucional Público */}
          <Route path="/" element={<HomePage />} />
          <Route path="/a-unes" element={<AboutPage />} />
          <Route path="/cursos" element={<CoursesPage />} />
          <Route path="/cursos/:slug" element={<CourseDetailPage />} />
          <Route path="/noticias" element={<NewsPage />} />
          <Route path="/noticias/:slug" element={<NewsDetailPage />} />
          <Route path="/contato" element={<ContactPage />} />
          <Route path="/inscreva-se" element={<EnrollPage />} />
          <Route path="/portal-academico" element={<AcademicPortalLoginPage />} />
          <Route path="/redefinir-senha" element={<ResetPasswordPage />} />

          {/* Painel Administrativo (Administrador e Secretaria Acadêmica) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/cursos"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminCoursesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/disciplinas"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminDisciplinesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/grades"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminCurriculaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/noticias"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminNewsEventsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/inscricoes"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminEnrollmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/mensagens"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminMessagesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/alunos"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminStudentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/professores"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminProfessorsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/turmas"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminClassesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/matriculas"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminMatriculationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/usuarios"
            element={
              <ProtectedRoute allowedRoles={['administrador']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/configuracoes"
            element={
              <ProtectedRoute allowedRoles={['administrador', 'secretaria']}>
                <AdminSettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Portal do Aluno */}
          <Route
            path="/aluno"
            element={
              <ProtectedRoute allowedRoles={['aluno']}>
                <StudentPortalPage />
              </ProtectedRoute>
            }
          />

          {/* Portal do Professor */}
          <Route
            path="/professor"
            element={
              <ProtectedRoute allowedRoles={['professor']}>
                <ProfessorPortalPage />
              </ProtectedRoute>
            }
          />

          {/* 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
