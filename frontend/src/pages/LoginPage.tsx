import { FormEvent, useState } from 'react';
import {
  GraduationCap,
  Info,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
} from 'lucide-react';
import { authClient, DEMO_CREDENTIALS } from '../auth';

export default function LoginPage() {
  const [email, setEmail] = useState(DEMO_CREDENTIALS.email);
  const [password, setPassword] = useState(DEMO_CREDENTIALS.password);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error: authError } = await authClient.signIn.email({
      email,
      password,
    });
    if (authError) {
      setError(
        authError.message === 'Invalid email or password'
          ? 'Email atau password salah'
          : authError.message ?? 'Login gagal, coba lagi',
      );
      setLoading(false);
    }
    // Bila sukses, useSession di App otomatis memuat ulang tampilan.
  };

  return (
    <div className="flex min-h-full items-center justify-center bg-gradient-to-br from-slate-950 via-brand-950 to-violet-950 px-4 py-10">
      <div className="w-full max-w-md animate-fade-in-up">
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-400 to-fuchsia-500 shadow-2xl shadow-brand-500/40">
            <GraduationCap className="h-8 w-8 text-white" />
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white">
            Cendekia AI
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Masuk untuk mulai belajar bersama
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-7 shadow-2xl backdrop-blur">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-[15px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-brand-400"
                  placeholder="email@contoh.com"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
                Password
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-[15px] text-white outline-none transition-colors placeholder:text-slate-500 focus:border-brand-400"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-violet-500 py-3 text-sm font-bold text-white shadow-lg shadow-brand-500/30 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              Masuk
            </button>
          </form>

          {/* Kredensial demo default */}
          <div className="mt-5 rounded-2xl border border-brand-400/20 bg-brand-500/10 p-4">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0 text-brand-300" />
              <p className="text-xs font-bold uppercase tracking-wider text-brand-300">
                Akun Demo Default
              </p>
            </div>
            <dl className="mt-2.5 space-y-1 text-[13px]">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Email</dt>
                <dd className="font-mono font-semibold text-slate-200">
                  {DEMO_CREDENTIALS.email}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Password</dt>
                <dd className="font-mono font-semibold text-slate-200">
                  {DEMO_CREDENTIALS.password}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Powered by Gemini AI
        </p>
      </div>
    </div>
  );
}
