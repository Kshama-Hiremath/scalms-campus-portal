import React, { useState } from 'react';
import { Boxes, Lock, Mail, ShieldAlert, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export const LoginScreen: React.FC = () => {
  const { loginWithCredentials, loginWithGoogle, switchDemoRole } = useAuth();
  const [email, setEmail] = useState('admin@scalms.edu');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await loginWithCredentials(email, password);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { label: 'Super Admin', email: 'admin@scalms.edu', pass: 'Admin@123', role: 'SUPER_ADMIN' },
    { label: 'Procurement Officer', email: 'procurement@scalms.edu', pass: 'Procure@123', role: 'PROCUREMENT_OFFICER' },
    { label: 'Asset Manager', email: 'manager@scalms.edu', pass: 'Manager@123', role: 'ASSET_MANAGER' },
    { label: 'Technician', email: 'tech1@scalms.edu', pass: 'Tech@123', role: 'TECHNICIAN' },
    { label: 'HOD CSE', email: 'hod.cse@scalms.edu', pass: 'Hod@123', role: 'DEPARTMENT_HEAD' },
    { label: 'Staff / Faculty', email: 'faculty1@scalms.edu', pass: 'Faculty@123', role: 'STAFF' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-900/50 mb-2">
            <Boxes className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">SCALMS Portal</h1>
          <p className="text-sm text-slate-400">
            Smart Campus Asset Lifecycle Management System
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-xs font-medium text-rose-400 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Institutional Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 placeholder-slate-600"
                  placeholder="name@college.edu"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 placeholder-slate-600"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-lg transition shadow-md shadow-emerald-900/30 disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In to Campus Portal'}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-800/80">
            <button
              onClick={() => loginWithGoogle().catch((e) => setError(e.message))}
              className="w-full py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition border border-slate-700 flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.02h3.86c2.26-2.09 3.685-5.17 3.685-9.12z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3.02c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.74-4.96H1.27v3.12C3.26 21.36 7.35 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.26 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.61H1.27C.46 8.23 0 10.06 0 12s.46 3.77 1.27 5.39l3.99-3.12z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.27 6.61l3.99 3.12c.96-2.85 3.61-4.98 6.74-4.98z"
                />
              </svg>
              Sign in with Google Workspace
            </button>
          </div>

          {/* Quick Demo Persona Shortcuts */}
          <div className="pt-2 border-t border-slate-800">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
              One-Click Quick Login as Persona
            </div>
            <div className="grid grid-cols-2 gap-2">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    switchDemoRole(acc.role as any);
                  }}
                  className="p-2 text-left bg-slate-950/80 hover:bg-slate-800 border border-slate-800/80 rounded-lg text-xs transition"
                >
                  <div className="font-semibold text-slate-200">{acc.label}</div>
                  <div className="text-[10px] text-slate-500 font-mono truncate">{acc.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-slate-500">
          Smart Campus Asset Lifecycle Management System • BMS Institute of Technology
        </div>
      </div>
    </div>
  );
};
