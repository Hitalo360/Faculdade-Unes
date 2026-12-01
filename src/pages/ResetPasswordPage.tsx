import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { UnesLogo } from '../components/UnesLogo';
import { SeoHead } from '../components/SeoHead';
import { useAuth } from '../contexts/AuthContext';

export function ResetPasswordPage() {
  const { updatePassword, user, loading } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    if (!user) {
      setStatus({
        type: 'error',
        text: 'Sessão de recuperação inválida ou expirada. Solicite um novo link no portal acadêmico.',
      });
      return;
    }
    if (password.length < 8) {
      setStatus({ type: 'error', text: 'A nova senha deve ter pelo menos 8 caracteres.' });
      return;
    }
    if (password !== confirm) {
      setStatus({ type: 'error', text: 'As senhas informadas não conferem.' });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await updatePassword(password);
      if (error) {
        setStatus({ type: 'error', text: error });
      } else {
        setStatus({
          type: 'success',
          text: 'Senha atualizada com sucesso. Você já pode acessar o portal acadêmico.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-4">
      <SeoHead title="Redefinir senha" description="Defina uma nova senha de acesso ao portal UNES." />
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-8 shadow-sm space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <UnesLogo variant="dark" />
          <h1 className="text-xl font-bold text-[#17253B]">Redefinir senha</h1>
        </div>

        {loading ? (
          <div className="py-6 text-center text-sm text-[#647084]">
            Validando sessão de recuperação...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!user && !status && (
              <div className="rounded-md p-3 text-xs flex items-start gap-2 bg-amber-50 text-amber-900 border border-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Acesse esta página através do link de recuperação enviado para o seu e-mail
                  institucional.
                </span>
              </div>
            )}

            <div>
              <label htmlFor="new-pass" className="block text-xs font-semibold text-[#17253B] mb-1.5">
                Nova senha
              </label>
              <input
                id="new-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-md px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="confirm-pass"
                className="block text-xs font-semibold text-[#17253B] mb-1.5"
              >
                Confirmar nova senha
              </label>
              <input
                id="confirm-pass"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full border border-slate-300 rounded-md px-3.5 py-2.5 text-sm"
              />
            </div>

            {status && (
              <div
                className={`rounded-md p-3 text-xs flex items-start gap-2 ${
                  status.type === 'success'
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-red-50 text-red-900 border border-red-200'
                }`}
              >
                {status.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{status.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !user}
              className="w-full py-2.5 rounded-md bg-[#17274F] hover:bg-[#233B78] text-white text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? 'Salvando...' : 'Atualizar senha'}
            </button>
          </form>
        )}

        <div className="text-center">
          <Link to="/portal-academico" className="text-xs font-medium text-[#233B78] hover:underline">
            Voltar ao Portal acadêmico
          </Link>
        </div>
      </div>
    </div>
  );
}
