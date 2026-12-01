import { useEffect, useState, type FormEvent } from 'react';
import { AdminLayout } from './AdminLayout';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import type {
  Contato,
  ContactStatus,
  EnrollmentRequestStatus,
  Inscricao,
  Perfil,
  UserRole,
} from '../../types/database';

/* ============================================================================
 * 1. INSCRIÇÕES (PROCESSO SELETIVO DEMONSTRATIVO)
 * ==========================================================================*/
export function AdminEnrollmentsPage() {
  const [items, setItems] = useState<Inscricao[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function load() {
    if (!supabase) {
      setErrorMsg('Serviço de banco de dados não configurado.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const { data, error } = await supabase
      .from('inscricoes')
      .select('*, curso:cursos(id, nome, slug)')
      .order('criado_em', { ascending: false });
    if (error) {
      setErrorMsg(error.message);
    } else if (data) {
      setItems(data as Inscricao[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(id: string, status: EnrollmentRequestStatus) {
    if (!supabase) return;
    setErrorMsg(null);
    const { error } = await supabase.from('inscricoes').update({ status }).eq('id', id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    load();
  }

  return (
    <AdminLayout title="Inscrições">
      <div className="space-y-4">
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 rounded-md px-4 py-2.5 text-xs font-medium text-red-900">
            {errorMsg}
          </div>
        )}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
              <tr>
                <th className="px-4 py-3 font-semibold">Candidato</th>
                <th className="px-4 py-3 font-semibold">Contato</th>
                <th className="px-4 py-3 font-semibold">Curso / Turno</th>
                <th className="px-4 py-3 font-semibold">Data</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#647084]">
                    Carregando inscrições...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#647084]">
                    Nenhuma inscrição recebida até o momento.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-medium text-[#17253B]">{item.nome_completo}</td>
                    <td className="px-4 py-3 text-xs text-[#647084]">
                      <div>{item.email}</div>
                      <div className="tabular-nums">{item.telefone}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-[#17253B]">
                        {item.curso?.nome || 'Curso'}
                      </div>
                      <div className="text-[#647084]">
                        {item.modalidade} • {item.turno_preferencia}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#647084] tabular-nums">
                      {new Date(item.criado_em).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          updateStatus(item.id, e.target.value as EnrollmentRequestStatus)
                        }
                        className="border border-slate-300 rounded px-2.5 py-1 text-xs"
                      >
                        <option value="pendente">Pendente</option>
                        <option value="em_analise">Em análise</option>
                        <option value="contato_realizado">Contato realizado</option>
                        <option value="aprovada">Aprovada</option>
                        <option value="cancelada">Cancelada</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        </div>
      </div>
    </AdminLayout>
  );
}

/* ============================================================================
 * 2. MENSAGENS DE CONTATO
 * ==========================================================================*/
export function AdminMessagesPage() {
  const [items, setItems] = useState<Contato[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function load() {
    if (!supabase) {
      setErrorMsg('Serviço de banco de dados não configurado.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const { data, error } = await supabase
      .from('contatos')
      .select('*')
      .order('criado_em', { ascending: false });
    if (error) {
      setErrorMsg(error.message);
    } else if (data) {
      setItems(data as Contato[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(id: string, status: ContactStatus) {
    if (!supabase) return;
    setErrorMsg(null);
    const { error } = await supabase.from('contatos').update({ status }).eq('id', id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    load();
  }

  return (
    <AdminLayout title="Mensagens">
      <div className="space-y-4">
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 rounded-md px-4 py-2.5 text-xs font-medium text-red-900">
            {errorMsg}
          </div>
        )}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-[#647084]">
            Carregando mensagens...
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-[#647084]">
            Nenhuma mensagem recebida.
          </div>
        ) : (
          items.map((msg) => (
            <article
              key={msg.id}
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#17253B]">{msg.nome_completo}</h3>
                  <p className="text-xs text-[#647084]">
                    {msg.email} · {new Date(msg.criado_em).toLocaleString('pt-BR')}
                  </p>
                </div>
                <select
                  value={msg.status}
                  onChange={(e) => updateStatus(msg.id, e.target.value as ContactStatus)}
                  className="border border-slate-300 rounded px-2.5 py-1.5 text-xs font-medium"
                >
                  <option value="novo">Novo</option>
                  <option value="em_atendimento">Em atendimento</option>
                  <option value="respondido">Respondido</option>
                  <option value="arquivado">Arquivado</option>
                </select>
              </div>
              <p className="text-sm text-[#17253B] leading-relaxed bg-[#F4F6FA] p-3.5 rounded-md">
                {msg.mensagem}
              </p>
            </article>
          ))
        )}
      </div>
    </AdminLayout>
  );
}

/* ============================================================================
 * 3. USUÁRIOS E PERMISSÕES (SOMENTE ADMINISTRADOR)
 * ==========================================================================*/
export function AdminUsersPage() {
  const { session, profile } = useAuth();
  const [users, setUsers] = useState<Perfil[]>([]);
  const [loading, setLoading] = useState(true);
  const [newUser, setNewUser] = useState({
    nome_completo: '',
    email: '',
    password: '',
    perfil: 'aluno' as UserRole,
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    if (!supabase) {
      setFeedback('Serviço de banco de dados não configurado.');
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.from('perfis').select('*').order('nome_completo');
    if (error) {
      setFeedback(error.message);
    } else if (data) {
      setUsers(data as Perfil[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRoleChange(userId: string, nextRole: UserRole) {
    if (!supabase || userId === profile?.id) return;
    setFeedback(null);
    const { error } = await supabase.from('perfis').update({ perfil: nextRole }).eq('id', userId);
    if (error) {
      setFeedback(error.message);
      return;
    }
    load();
  }

  async function handleToggleActive(u: Perfil) {
    if (!supabase || u.id === profile?.id) return;
    setFeedback(null);
    const { error } = await supabase.from('perfis').update({ ativo: !u.ativo }).eq('id', u.id);
    if (error) {
      setFeedback(error.message);
      return;
    }
    load();
  }

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!session?.access_token) return;

    try {
      const response = await fetch('/api/admin-users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(newUser),
      });

      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setFeedback(data.error || 'Não foi possível criar o usuário.');
        return;
      }

      setNewUser({ nome_completo: '', email: '', password: '', perfil: 'aluno' });
      setFeedback('Conta acadêmica criada com sucesso.');
      load();
    } catch {
      setFeedback('Serviço administrativo de criação de usuários indisponível neste ambiente.');
    }
  }

  return (
    <AdminLayout title="Usuários">
      <div className="space-y-6">
        <form
          onSubmit={handleCreateUser}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <h2 className="text-sm font-bold text-[#17253B]">Cadastrar nova conta acadêmica</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Nome completo"
              value={newUser.nome_completo}
              onChange={(e) => setNewUser({ ...newUser, nome_completo: e.target.value })}
              className="border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              placeholder="E-mail institucional"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              className="border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Senha inicial (mín. 8)"
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              className="border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <select
                value={newUser.perfil}
                onChange={(e) => setNewUser({ ...newUser, perfil: e.target.value as UserRole })}
                className="flex-1 border border-slate-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="aluno">Aluno</option>
                <option value="professor">Professor</option>
                <option value="secretaria">Secretaria</option>
                <option value="administrador">Administrador</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-[#17274F] text-white text-sm font-semibold"
              >
                Criar
              </button>
            </div>
          </div>
          {feedback && <p className="text-xs font-medium text-[#233B78]">{feedback}</p>}
        </form>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F4F6FA] border-b border-slate-200 text-xs uppercase text-[#647084]">
              <tr>
                <th className="px-4 py-3 font-semibold">Nome</th>
                <th className="px-4 py-3 font-semibold">E-mail</th>
                <th className="px-4 py-3 font-semibold">Perfil</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#647084]">
                    Carregando...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium text-[#17253B]">{u.nome_completo}</td>
                    <td className="px-4 py-3 text-[#647084]">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        disabled={u.id === profile?.id}
                        value={u.perfil}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                        className="border border-slate-300 rounded px-2.5 py-1 text-xs disabled:opacity-60"
                      >
                        <option value="aluno">Aluno</option>
                        <option value="professor">Professor</option>
                        <option value="secretaria">Secretaria acadêmica</option>
                        <option value="administrador">Administrador</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={u.id === profile?.id}
                        onClick={() => handleToggleActive(u)}
                        className={`text-xs font-semibold disabled:opacity-50 ${
                          u.ativo ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {u.ativo ? 'Ativo' : 'Inativo'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}

/* ============================================================================
 * 4. CONFIGURAÇÕES DA CONTA
 * ==========================================================================*/
export function AdminSettingsPage() {
  const { profile, updatePassword, refreshProfile } = useAuth();
  const [nome, setNome] = useState(profile?.nome_completo || '');
  const [telefone, setTelefone] = useState(profile?.telefone || '');
  const [newPass, setNewPass] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    setNome(profile?.nome_completo || '');
    setTelefone(profile?.telefone || '');
  }, [profile?.nome_completo, profile?.telefone]);

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !profile) return;
    setMsg(null);
    const { error } = await supabase
      .from('perfis')
      .update({ nome_completo: nome.trim(), telefone: telefone.trim() || null })
      .eq('id', profile.id);
    if (error) {
      setMsg(error.message);
      return;
    }
    await refreshProfile();
    setMsg('Dados cadastrais atualizados.');
  }

  async function handlePasswordSave(e: FormEvent) {
    e.preventDefault();
    if (newPass.length < 8) {
      setMsg('A senha deve ter pelo menos 8 caracteres.');
      return;
    }
    const { error } = await updatePassword(newPass);
    setMsg(error || 'Senha alterada com sucesso.');
    setNewPass('');
  }

  return (
    <AdminLayout title="Configurações">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleProfileSave}
          className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#17253B]">Meu perfil institucional</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Nome completo</label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Telefone</label>
            <input
              type="text"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-[#233B78] text-white text-sm font-semibold"
          >
            Salvar alterações
          </button>
        </form>

        <form
          onSubmit={handlePasswordSave}
          className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#17253B]">Segurança e senha</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Nova senha</label>
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-[#17274F] text-white text-sm font-semibold"
          >
            Atualizar senha
          </button>
          {msg && <p className="text-xs font-medium text-[#233B78]">{msg}</p>}
        </form>
      </div>
    </AdminLayout>
  );
}
