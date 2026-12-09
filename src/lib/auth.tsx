import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from './supabase';
import type { Role } from './types';

interface AuthState { session: Session | null; role: Role | null; loading: boolean }
const Ctx = createContext<AuthState>({ session: null, role: null, loading: true });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); if (!data.session) setLoading(false); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); if (!s) { setRole(null); setLoading(false); } });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    supabase.from('profiles').select('role').eq('id', session.user.id).single()
      .then(({ data }) => setRole((data?.role as Role) ?? 'USER'))
      .then(() => setLoading(false), () => setLoading(false));
  }, [session?.user.id]);

  return <Ctx.Provider value={{ session, role, loading }}>{children}</Ctx.Provider>;
}
