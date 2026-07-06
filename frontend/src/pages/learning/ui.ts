// Helper & konstanta bersama untuk Learning Manager.

export const DAY_NAMES = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
];

export const TASK_TYPE_META: Record<string, { label: string; cls: string }> = {
  tugas: { label: 'Tugas', cls: 'bg-sky-100 text-sky-700' },
  praktikum: { label: 'Praktikum', cls: 'bg-emerald-100 text-emerald-700' },
  kuis: { label: 'Kuis', cls: 'bg-amber-100 text-amber-700' },
  proyek: { label: 'Proyek', cls: 'bg-violet-100 text-violet-700' },
  ujian: { label: 'Ujian', cls: 'bg-rose-100 text-rose-700' },
};

export const ATTENDANCE_META: Record<string, { label: string; cls: string; active: string }> = {
  hadir: {
    label: 'Hadir',
    cls: 'bg-emerald-100 text-emerald-700',
    active: 'bg-emerald-600 text-white',
  },
  izin: {
    label: 'Izin',
    cls: 'bg-sky-100 text-sky-700',
    active: 'bg-sky-600 text-white',
  },
  sakit: {
    label: 'Sakit',
    cls: 'bg-amber-100 text-amber-700',
    active: 'bg-amber-500 text-white',
  },
  alpa: {
    label: 'Alpa',
    cls: 'bg-rose-100 text-rose-700',
    active: 'bg-rose-600 text-white',
  },
};

export const LEVEL_LABELS: Record<string, string> = {
  sd: 'SD',
  smp: 'SMP',
  sma: 'SMA',
  smk: 'SMK',
  d3: 'D3',
  d4: 'D4',
  s1: 'S1',
  s2: 'S2',
  s3: 'S3',
  lainnya: 'Lainnya',
};

export const ENROLLMENT_STATUS_LABELS: Record<string, string> = {
  aktif: 'Aktif',
  lulus: 'Lulus',
  cuti: 'Cuti',
  selesai: 'Selesai',
};

export const ACTIVITY_CATEGORY_META: Record<
  string,
  { label: string; cls: string }
> = {
  organisasi: { label: 'Organisasi', cls: 'bg-blue-100 text-blue-700' },
  olahraga: { label: 'Olahraga', cls: 'bg-emerald-100 text-emerald-700' },
  kerja: { label: 'Kerja', cls: 'bg-slate-200 text-slate-700' },
  les: { label: 'Les/Kursus', cls: 'bg-amber-100 text-amber-700' },
  ibadah: { label: 'Ibadah', cls: 'bg-teal-100 text-teal-700' },
  komunitas: { label: 'Komunitas', cls: 'bg-pink-100 text-pink-700' },
  lainnya: { label: 'Lainnya', cls: 'bg-slate-100 text-slate-600' },
};

export const COMPONENT_SOURCES = [
  { value: 'manual', label: 'Manual' },
  { value: 'kehadiran', label: 'Otomatis: Kehadiran' },
  { value: 'tugas', label: 'Otomatis: Rata-rata Tugas' },
  { value: 'praktikum', label: 'Otomatis: Rata-rata Praktikum' },
  { value: 'ujian', label: 'Otomatis: Rata-rata Ujian' },
];

export const COURSE_COLORS = [
  '#0ea5e9',
  '#2563eb',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
];

// Kelas Tailwind yang sering dipakai (dengan varian dark mode)
export const inputCls =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-brand-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500';
export const selectCls =
  'rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-brand-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';
export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-brand-500/25 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:shadow-none';
export const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:border-brand-300 hover:text-brand-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-brand-500 dark:hover:text-brand-300';
export const cardCls =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900';

// ---------- Tanggal ----------

export function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayKey(): string {
  return localDateKey(new Date());
}

export function fmtDate(value: string | Date): string {
  return new Date(value).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function fmtDateTime(value: string | Date): string {
  return new Date(value).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Nilai untuk input datetime-local dari ISO string. */
export function toLocalInput(value: string | Date): string {
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Badge urgensi deadline (visualisasi H-x). */
export function deadlineBadge(dueDate: string): { label: string; cls: string } {
  const now = new Date();
  const due = new Date(dueDate);
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startDue = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const diffDays = Math.round(
    (startDue.getTime() - startToday.getTime()) / 86_400_000,
  );

  if (diffDays < 0) {
    return {
      label: `Terlambat ${-diffDays} hari`,
      cls: 'bg-rose-600 text-white',
    };
  }
  if (diffDays === 0) {
    return due < now
      ? { label: 'Terlambat hari ini', cls: 'bg-rose-600 text-white' }
      : { label: 'Hari ini', cls: 'bg-rose-100 text-rose-700' };
  }
  if (diffDays === 1) return { label: 'Besok', cls: 'bg-amber-100 text-amber-700' };
  if (diffDays <= 7)
    return { label: `H-${diffDays}`, cls: 'bg-yellow-100 text-yellow-700' };
  return { label: `H-${diffDays}`, cls: 'bg-slate-100 text-slate-500' };
}
