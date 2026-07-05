import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../api';
import { SKIP_KEY_FLAG } from '../auth';
import type { ApiKeyStatus } from '../types';

export default function SetupKeyPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<ApiKeyStatus | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getApiKeyStatus().then(setStatus).catch(() => setStatus(null));
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await api.setApiKey(apiKey.trim());
      localStorage.removeItem(SKIP_KEY_FLAG);
      navigate('/', { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  const handleSkip = () => {
    localStorage.setItem(SKIP_KEY_FLAG, '1');
    navigate('/', { replace: true });
  };

  const handleRemove = async () => {
    try {
      setStatus(await api.removeApiKey());
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="flex min-h-full items-center justify-center bg-gradient-to-br from-slate-950 via-brand-950 to-violet-950 px-4 py-10">
      <div className="w-full max-w-lg animate-fade-in-up">
        <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-8 shadow-2xl backdrop-blur">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-amber-500/30">
            <KeyRound className="h-7 w-7 text-white" />
          </div>

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-white">
            Hubungkan Gemini API Key
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Cendekia menggunakan Google Gemini untuk menjawab pertanyaan,
            embedding RAG, dan fitur AI di Learning Manager. API key tersimpan
            aman di akun Anda.
          </p>

          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-300 hover:text-brand-200"
          >
            Buat API key gratis di Google AI Studio
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {status?.hasKey && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                <div>
                  <p className="text-sm font-semibold text-emerald-200">
                    API key sudah terpasang
                  </p>
                  <p className="font-mono text-xs text-emerald-300/70">
                    {status.masked}
                  </p>
                </div>
              </div>
              <button
                onClick={handleRemove}
                title="Hapus API key"
                className="rounded-lg p-2 text-emerald-300/60 hover:bg-white/5 hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}

          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div className="relative">
              <Sparkles className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={show ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={
                  status?.hasKey ? 'Ganti dengan API key baru...' : 'AIzaSy...'
                }
                className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-12 font-mono text-sm text-white outline-none transition-colors placeholder:text-slate-500 focus:border-brand-400"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-slate-200"
              >
                {show ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
                {error}
              </p>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving || !apiKey.trim()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-violet-500 py-3 text-sm font-bold text-white shadow-lg shadow-brand-500/30 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan API Key
              </button>
              <button
                type="button"
                onClick={handleSkip}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/5"
              >
                Lewati dulu
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>

          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Anda tetap bisa menjelajahi aplikasi tanpa API key — fitur AI baru
            aktif setelah key diisi. Key bisa diatur kapan saja lewat menu
            <span className="font-semibold text-slate-400"> API Key </span>
            di sidebar.
          </p>
        </div>
      </div>
    </div>
  );
}
