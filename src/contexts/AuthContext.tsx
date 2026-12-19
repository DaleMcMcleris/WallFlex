import React, { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { loadDb } from '@/lib/db/store';
import type { AppRole, UserProfile } from '@/types/database';

const SESSION_KEY = 'wallflex_active_user_id';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  mode: 'supabase' | 'local-demo';
  signIn: (email: string, password: string) => Promise<void>;
  signInAsDemoUser: (profileId: string) => void;
  signOut: () => Promise<void>;
  hasRole: (...roles: AppRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const mode = isSupabaseConfigured ? 'supabase' : 'local-demo';

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getSession().then(async ({ data }) => {
        if (data.session?.user) {
          const { data: prof } = await supabase!
            .from('profiles')
            .select('*, user_roles(role)')
            .eq('id', data.session.user.id)
            .single();
          if (prof) {
            setUser({
              ...prof,
              roles: (prof.user_roles ?? []).map((r: { role: AppRole }) => r.role),
            });
          }
        }
        setLoading(false);
      });
      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!session) setUser(null);
      });
      return () => sub.subscription.unsubscribe();
    } else {
      const savedId = localStorage.getItem(SESSION_KEY);
      const db = loadDb();
      if (savedId) {
        const found = db.profiles.find((p) => p.id === savedId && p.is_active);
        if (found) setUser(found);
      } else {
        // Default signed-out so user can choose role or sign in cleanly
        setUser(null);
      }
      setLoading(false);
    }
  }, []);

  const signIn = async (email: string, password: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data.user) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('*, user_roles(role)')
          .eq('id', data.user.id)
          .single();
        if (prof) {
          setUser({
            ...prof,
            roles: (prof.user_roles ?? []).map((r: { role: AppRole }) => r.role),
          });
        }
      }
      return;
    }

    const db = loadDb();
    const found = db.profiles.find(
      (p) => p.email.toLowerCase() === email.trim().toLowerCase() && p.is_active,
    );
    if (!found) {
      throw new Error('No active account found for that email address. Use a demo account below.');
    }
    if (!password || password.length < 4) {
      throw new Error('Please enter your password (minimum 4 characters in Demo Mode).');
    }
    localStorage.setItem(SESSION_KEY, found.id);
    setUser(found);
  };

  const signInAsDemoUser = (profileId: string) => {
    const db = loadDb();
    const found = db.profiles.find((p) => p.id === profileId && p.is_active);
    if (!found) return;
    localStorage.setItem(SESSION_KEY, found.id);
    setUser(found);
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  };

  const hasRole = (...roles: AppRole[]) => {
    if (!user) return false;
    return user.roles.some((r) => roles.includes(r));
  };

  return (
    <AuthContext.Provider value={{ user, loading, mode, signIn, signInAsDemoUser, signOut, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
