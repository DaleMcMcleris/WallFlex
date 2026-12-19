import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Lock, ShieldCheck, ArrowRight, Database } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useDb } from '@/contexts/DbContext';
import { ROLE_LABELS } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export function LoginPage() {
  const { signIn, signInAsDemoUser, mode } = useAuth();
  const { db, school } = useDb();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@wallflex-demo.ac.zw');
  const [password, setPassword] = useState('demo1234');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await signIn(email, password);
      toast.success('Signed in to WallFlex');
      navigate('/');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-slate-950 text-white p-12">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-lg shadow-lg">
            W
          </div>
          <div>
            <div className="text-lg font-semibold tracking-tight">WallFlex</div>
            <div className="text-xs text-slate-400">School Management System</div>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-semibold tracking-tight leading-tight">
            Reliable school administration built for Zimbabwean schools.
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Centralize learner records, individual subject registrations, multi-currency USD &amp; ZWG fee accounting, printable receipts, attendance registers, and ZIMSEC-ready academic reporting in one secure platform.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              ['USD & ZWG Ledgers', 'Strictly separated balances'],
              ['Subject Tracking', 'Live per-learner counts'],
              ['Printable Receipts', 'PDF & print-ready'],
              ['Role-Based RLS', 'Enforced at database level'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                <div className="text-xs font-semibold text-white">{title}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-500">
          {school.name} • {school.city}, Zimbabwe
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2.5 mb-2">
            <div className="h-9 w-9 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white">W</div>
            <div>
              <div className="text-base font-semibold text-slate-900">WallFlex</div>
              <div className="text-xs text-slate-500">School Management System</div>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Sign in</h2>
            <p className="text-sm text-slate-500 mt-1">
              Access {school.name} administration portal.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              <Lock className="h-4 w-4" />
              {submitting ? 'Signing in...' : 'Sign in to WallFlex'}
            </Button>
          </form>

          {mode === 'local-demo' && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
                  <Database className="h-3.5 w-3.5 text-blue-600" />
                  Quick Demo Role Sign-In
                </div>
                <Badge variant="blue">Local DB</Badge>
              </div>
              <p className="text-[11px] text-blue-800/80">
                No Supabase credentials detected in <code className="font-mono">.env</code>. Select any role below to test live permissions, CRUD, fees, receipts &amp; reports immediately:
              </p>
              <div className="space-y-1.5">
                {db.profiles.slice(0, 5).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      signInAsDemoUser(p.id);
                      toast.success(`Signed in as ${ROLE_LABELS[p.roles[0]]}`);
                      navigate(p.roles[0] === 'parent' ? '/parent-portal' : '/');
                    }}
                    className="w-full flex items-center justify-between rounded-lg border border-blue-200/80 bg-white px-3 py-2 text-left hover:border-blue-400 hover:bg-blue-50/50 transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                        {ROLE_LABELS[p.roles[0]]}
                      </div>
                      <div className="text-[11px] text-slate-500">{p.full_name} • {p.email}</div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
