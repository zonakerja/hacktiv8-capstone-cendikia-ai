import {
  Calculator,
  Dna,
  GraduationCap,
  Landmark,
  ListChecks,
} from 'lucide-react';

const SUGGESTIONS = [
  {
    icon: Calculator,
    label: 'Matematika',
    prompt: 'Jelaskan teorema Pythagoras dengan analogi sederhana',
    color: 'from-sky-500 to-blue-600',
  },
  {
    icon: Dna,
    label: 'Biologi',
    prompt: 'Apa perbedaan mitosis dan meiosis? Buat tabel perbandingannya',
    color: 'from-emerald-500 to-teal-600',
  },
  {
    icon: Landmark,
    label: 'Sejarah',
    prompt: 'Ceritakan latar belakang dan makna Sumpah Pemuda 1928',
    color: 'from-amber-500 to-orange-600',
  },
  {
    icon: ListChecks,
    label: 'Kuis',
    prompt: 'Buatkan 5 soal kuis pilihan ganda tentang tata surya',
    color: 'from-pink-500 to-rose-600',
  },
];

export default function EmptyState({
  onSuggestion,
}: {
  onSuggestion: (prompt: string) => void;
}) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-6 py-10">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-[2rem] bg-gradient-to-br from-brand-500 via-blue-600 to-cyan-500 shadow-xl shadow-brand-500/30">
        <GraduationCap className="h-10 w-10 text-white" />
      </div>
      <h1 className="text-center text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
        Halo! Aku{' '}
        <span className="bg-gradient-to-r from-brand-600 to-cyan-500 bg-clip-text text-transparent">
          Cendekia
        </span>{' '}
        👋
      </h1>
      <p className="mt-3 max-w-md text-center text-[15px] leading-relaxed text-slate-500 dark:text-slate-400">
        Sahabat belajarmu yang ditenagai Gemini AI. Tanyakan apa saja — dari
        PR matematika sampai materi kuliah. Untuk tanya-jawab langsung dari
        dokumenmu, buka <span className="font-bold">Notebook RAG</span> di
        sidebar.
      </p>

      <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
        {SUGGESTIONS.map((item) => (
          <button
            key={item.label}
            onClick={() => onSuggestion(item.prompt)}
            className="group flex items-start gap-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${item.color} shadow-md`}
            >
              <item.icon className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{item.label}</p>
              <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-slate-500 dark:text-slate-400 group-hover:text-slate-600">
                {item.prompt}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
