import { createClient } from '@supabase/supabase-js';

interface VercelRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

const VALID_ROLES = new Set(['administrador', 'secretaria', 'professor', 'aluno']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(503).json({
      error: 'Configuração administrativa do servidor indisponível.',
    });
  }

  const authHeader = req.headers.authorization;
  const token =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';

  if (!token) {
    return res.status(401).json({ error: 'Autenticação obrigatória.' });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Valida JWT do solicitante e verifica se possui perfil 'administrador'
  const {
    data: { user: caller },
    error: authError,
  } = await adminClient.auth.getUser(token);

  if (authError || !caller) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  const { data: callerProfile, error: profileError } = await adminClient
    .from('perfis')
    .select('perfil, ativo')
    .eq('id', caller.id)
    .single();

  if (profileError || !callerProfile?.ativo || callerProfile.perfil !== 'administrador') {
    return res.status(403).json({ error: 'Acesso restrito a administradores.' });
  }

  const payload = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as {
    email?: unknown;
    password?: unknown;
    nome_completo?: unknown;
    perfil?: unknown;
    telefone?: unknown;
  };

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';
  const nomeCompleto =
    typeof payload.nome_completo === 'string' ? payload.nome_completo.trim() : '';
  const perfil = typeof payload.perfil === 'string' ? payload.perfil : 'aluno';
  const telefone = typeof payload.telefone === 'string' ? payload.telefone.trim() : null;

  if (!email || !email.includes('@') || nomeCompleto.length < 2 || password.length < 8) {
    return res.status(400).json({
      error: 'Informe nome completo, e-mail válido e senha com no mínimo 8 caracteres.',
    });
  }

  if (!VALID_ROLES.has(perfil)) {
    return res.status(400).json({ error: 'Perfil de acesso inválido.' });
  }

  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { nome_completo: nomeCompleto },
  });

  if (createError || !created.user) {
    return res.status(400).json({
      error: createError?.message ?? 'Não foi possível criar a conta.',
    });
  }

  const { error: upsertError } = await adminClient.from('perfis').upsert({
    id: created.user.id,
    email,
    nome_completo: nomeCompleto,
    perfil,
    telefone,
    ativo: true,
  });

  if (upsertError) {
    return res.status(500).json({ error: 'Usuário criado, mas falhou ao gravar perfil.' });
  }

  return res.status(201).json({
    id: created.user.id,
    email,
    nome_completo: nomeCompleto,
    perfil,
  });
}
