import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { SeoHead } from '../components/SeoHead';
import { InstitutionalBanner } from '../components/InstitutionalBanner';
import { submitContactMessage } from '../services/institutionalService';

interface FormErrors {
  nome?: string;
  email?: string;
  mensagem?: string;
}

export function ContactPage() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [website, setWebsite] = useState(''); // honeypot anti-spam
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  function validate(): boolean {
    const nextErrors: FormErrors = {};
    if (nome.trim().length < 3) {
      nextErrors.nome = 'Informe seu nome completo.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Informe um endereço de e-mail válido.';
    }
    if (mensagem.trim().length < 10) {
      nextErrors.mensagem = 'Escreva uma mensagem com pelo menos 10 caracteres.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const result = await submitContactMessage({
        nome_completo: nome,
        email,
        mensagem,
        website,
      });

      if (result.ok) {
        setFeedback({ type: 'success', text: result.message });
        setNome('');
        setEmail('');
        setMensagem('');
        setErrors({});
      } else {
        setFeedback({ type: 'error', text: result.message });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <SeoHead
        title="Contato"
        description="Fale com a UNES Universidade em Betim, Minas Gerais. Atendimento acadêmico e orientação sobre cursos."
      />

      <InstitutionalBanner
        title="Fale com a UNES"
        subtitle="Estamos aqui para orientar você."
      />

      <section className="py-12 md:py-16 bg-[#F4F6FA]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Primeira coluna: Formulário */}
            <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-lg p-7 sm:p-8 shadow-[0_6px_24px_rgba(16,28,57,0.05)]">
              <h2 className="text-2xl font-bold text-[#17253B]">Fale com a UNES</h2>

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                {/* Honeypot anti-spam */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold text-[#17253B] mb-1.5"
                  >
                    Nome completo
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    aria-invalid={Boolean(errors.nome)}
                    className="w-full bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15"
                  />
                  {errors.nome && (
                    <p className="mt-1 text-xs text-red-600">{errors.nome}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold text-[#17253B] mb-1.5"
                  >
                    E-mail
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    className="w-full bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold text-[#17253B] mb-1.5"
                  >
                    Mensagem
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={mensagem}
                    onChange={(e) => setMensagem(e.target.value)}
                    aria-invalid={Boolean(errors.mensagem)}
                    className="w-full bg-white border border-slate-300 rounded-md px-3.5 py-2.5 text-sm text-[#17253B] focus:outline-none focus:border-[#233B78] focus:ring-2 focus:ring-[#233B78]/15 resize-y"
                  />
                  {errors.mensagem && (
                    <p className="mt-1 text-xs text-red-600">{errors.mensagem}</p>
                  )}
                </div>

                {feedback && (
                  <div
                    role="status"
                    className={`rounded-md p-3.5 text-xs sm:text-sm flex items-start gap-2.5 ${
                      feedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                        : 'bg-red-50 text-red-900 border border-red-200'
                    }`}
                  >
                    {feedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-md bg-[#233B78] hover:bg-[#17274F] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                  >
                    {submitting ? 'Enviando...' : 'Enviar mensagem'}
                  </button>
                </div>

                <p className="text-[11px] text-[#647084] pt-1">
                  Formulário demonstrativo. Não informe dados pessoais reais.
                </p>
              </form>
            </div>

            {/* Segunda coluna: Informações institucionais */}
            <div className="lg:col-span-6 lg:pt-14 space-y-4">
              <h2 className="text-2xl font-bold text-[#17253B]">Estamos em Betim</h2>
              <p className="text-sm sm:text-base text-[#647084]">Minas Gerais, Brasil.</p>
              <p className="text-sm sm:text-base text-[#647084] leading-relaxed max-w-md">
                Atendimento acadêmico e orientação sobre cursos, ingresso e vida universitária.
              </p>
              <p className="text-sm text-[#647084] leading-relaxed max-w-md">
                Este portal é um projeto de ensino, sem processo seletivo oficial.
              </p>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
