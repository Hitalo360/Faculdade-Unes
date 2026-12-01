import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Perfil } from '../types/database';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Perfil | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null; profile: Perfil | null }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Perfil | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile(userId: string): Promise<Perfil | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('perfis')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      setProfile(null);
      return null;
    }

    const parsed = data as Perfil;
    if (!parsed.ativo) {
      await supabase.auth.signOut();
      setUser(null);
      setSession(null);
      setProfile(null);
      return null;
    }

    setProfile(parsed);
    return parsed;
  }

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        await loadProfile(data.session.user.id);
      }
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        await loadProfile(newSession.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string) {
    if (!supabase) {
      return {
        error: 'Serviço de autenticação acadêmica indisponível no momento.',
        profile: null,
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user) {
      return {
        error: 'Credenciais inválidas ou acesso não autorizado.',
        profile: null,
      };
    }

    const loadedProfile = await loadProfile(data.user.id);
    if (!loadedProfile || !loadedProfile.ativo) {
      await supabase.auth.signOut();
      return {
        error: 'Perfil acadêmico inativo ou não localizado.',
        profile: null,
      };
    }

    return { error: null, profile: loadedProfile };
  }

  async function signOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
    setProfile(null);
  }

  async function sendPasswordReset(email: string) {
    if (!supabase) {
      return { error: 'Serviço de recuperação de senha indisponível no momento.' };
    }
    const redirectTo = `${window.location.origin}/redefinir-senha`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo,
    });
    if (error) {
      return { error: 'Não foi possível enviar as instruções de recuperação.' };
    }
    return { error: null };
  }

  async function updatePassword(newPassword: string) {
    if (!supabase) {
      return { error: 'Serviço indisponível no momento.' };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { error: 'Não foi possível atualizar a senha.' };
    }
    return { error: null };
  }

  async function refreshProfile() {
    if (user) {
      await loadProfile(user.id);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        configured: isSupabaseConfigured,
        signIn,
        signOut,
        sendPasswordReset,
        updatePassword,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider');
  }
  return ctx;
}
