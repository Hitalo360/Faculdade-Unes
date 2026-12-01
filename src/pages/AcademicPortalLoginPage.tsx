import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { UnesLogo } from '../components/UnesLogo';
import { SeoHead } from '../components/SeoHead';
import { useAuth } from '../contexts/AuthContext';

export function AcademicPortalLoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile, configured, signIn, sendPasswordReset } = useAuth();

  const initialTab = searchParams.get('perfil') === 'professor' ? 'professor' : 'aluno';
  const [activeTab, setActiveTab] = useState<'aluno' | 'professor'>(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [sendingReset, setSendingReset] = useState(false);

  useEffect(() => {
    const param = searchParams.get('perfil');
    if (param === 'professor' || param === 'aluno') {
      setActiveTab(param);
    }
  }, [searchParams]);

  useEffect(() => {
    if (user && profile?.ativo) {
      if (profile.perfil === 'administrador' || profile.perfil === 'secretaria') {
        navigate('/admin', { replace: true });
      } else if (profile.perfil === 'professor') {
        navigate('/professor', { replace: true });
      } else {
        navigate('/aluno', { replace: true });
      }
    }
  }, [user, profile, navigate]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Informe seu e-mail institucional e senha.');
      return;
    }

    if (!configured) {
      setErrorMsg('Serviço de autenticação acadêmica indisponível no momento.');
      return;
    }

    setSubmitting(true);
    try {
      const { error, profile: loggedProfile } = await signIn(email, password);
      if (error || !loggedProfile) {
        setErrorMsg(error || 'Não foi possível autenticar.');
        return;
      }

      if (loggedProfile.perfil === 'administrador' || loggedProfile.perfil === 'secretaria') {
        navigate('/admin', { replace: true });
      } else if (loggedProfile.perfil === 'professor') {
        navigate('/professor', { replace: true });
      } else {
        navigate('/aluno', { replace: true });
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePasswordReset(e: FormEvent) {
    e.preventDefault();
    setResetFeedback(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())) {
      setResetFeedback({ type: 'error', text: 'Informe um e-mail válido.' });
      return;
    }

    setSendingReset(true);
    try {
      const { error } = await sendPasswordReset(resetEmail);
      if (error) {
        setResetFeedback({ type: 'error', text: error });
      } else {
        setResetFeedback({
          type: 'success',
          text: 'Se o e-mail estiver cadastrado, enviaremos as instruções de redefinição.',
        });
      }
    } finally {
      setSendingReset(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex flex-col justify-between">
      <SeoHead
        title="Portal acadêmico"
        description="Acesse a Área do Aluno ou Área do Professor da UNES Universidade."
      />

      <div className="bg-[#101C39] text-slate-200 text-xs py-2 px-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <span className="uppercase tracking-[0.06em] font-medium">BETIM • MINAS GERAIS</span>
          <span className="hidden sm:inline text-slate-300">Portal Acadêmico UNES</span>
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-lg shadow-[0_10px_30px_rgba(16,28,57,0.06)] p-7 sm:p-9 space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <Link to="/" aria-label="UNES Universidade">
              <UnesLogo variant="dark" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-[#17253B]">Portal acadêmico</h1>
              <p className="mt-1 text-xs text-[#647084]">
                Acesse serviços acadêmicos, notas, frequência e turmas.
              </p>
            </div>
          </div>

          {/* Seletor de perfil */}
          <div
            className="grid grid-cols-2 gap-1 p-1 bg-[#F4F6FA] border border-slate-200 rounded-md"
            role="tablist"
            aria-label="Tipo de acesso"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'aluno'}
              onClick={() => setActiveTab('aluno')}
              className={`py-2 text-xs sm:text-sm font-semibold rounded transition-colors ${
                activeTab === 'aluno'
                  ? 'bg-[#17274F] text-white shadow-xs'
                  : 'text-[#647084] hover:text-[#17253B]'
              }`}
            >
              Área do aluno
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'professor'}
              onClick={() => setActiveTab('professor')}
              className={`py-2 text-xs sm:text-sm font-semibold rounded transition-colors ${
                activeTab === 'professor'
                  ? 'bg-[#17274F] text-white shadow-xs'
                  : 'text-[#647084] hover:text-[#17253B]'
              }`}
            >
              Área do professor
            </button>
          </div>

          {!configured && (
            <div className="rounded-md bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-900 leading-relaxed">
              Serviço de autenticação temporariamente indisponível.
            </div>
          )}

          {forgotOpen ? (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div>
                <h2 className="text-sm font-bold text-[#17253B]">Recuperar senha</h2>
                <p className="mt-1 text-xs text-[#647084]">
                  Informe seu e-mail cadastrado para receber o link de redefinição.
                </p>
              </div>

              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-semibold text-[#17253B] mb-1.5"
                >
                  E-mail institucional
                </label>
                <input
                  id="reset-email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15"
                />
              </div>

              {resetFeedback && (
                <div
                  className={`rounded-md p-3 text-xs flex items-start gap-2 ${
                    resetFeedback.type === 'success'
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                      : 'bg-red-50 text-red-900 border border-red-200'
                  }`}
                >
                  {resetFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{resetFeedback.text}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen(false);
                    setResetFeedback(null);
                  }}
                  className="text-xs font-medium text-[#647084] hover:text-[#17253B]"
                >
                  Voltar ao login
                </button>
                <button
                  type="submit"
                  disabled={sendingReset}
                  className="px-4 py-2 rounded-md bg-[#233B78] hover:bg-[#17274F] text-white text-xs font-semibold disabled:opacity-60"
                >
                  {sendingReset ? 'Enviando...' : 'Enviar instruções'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="portal-email"
                  className="block text-xs font-semibold text-[#17253B] mb-1.5"
                >
                  {activeTab === 'aluno'
                    ? 'E-mail ou identificação acadêmica'
                    : 'E-mail docente ou administrativo'}
                </label>
                <input
                  id="portal-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@unes.edu.br"
                  className="w-full bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="portal-password"
                  className="block text-xs font-semibold text-[#17253B] mb-1.5"
                >
                  Senha
                </label>
                <div className="relative">
                  <input
                    id="portal-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-md pl-3.5 pr-10 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Visualizar senha'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#647084] hover:text-[#17253B]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-xs font-medium text-[#233B78] hover:underline"
                >
                  Esqueci minha senha
                </button>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-md p-3 bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-md bg-[#17274F] hover:bg-[#233B78] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {submitting ? 'Autenticando...' : 'Entrar'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-200 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#647084] hover:text-[#17274F] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar ao site institucional
            </Link>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-[#647084]">
        © 2026 UNES Universidade — Projeto acadêmico fictício.
      </footer>
    </div>
  );
}
