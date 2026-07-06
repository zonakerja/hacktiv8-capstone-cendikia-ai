import { FormEvent, useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../api';
import ConfirmDialog from '../../components/ConfirmDialog';
import type { Course, LearningTask } from '../../types';
import {
  btnGhost,
  btnPrimary,
  cardCls,
  deadlineBadge,
  fmtDateTime,
  inputCls,
  selectCls,
  TASK_TYPE_META,
} from './ui';

const FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'tugas', label: 'Tugas' },
  { id: 'praktikum', label: 'Praktikum' },
  { id: 'kuis', label: 'Kuis' },
  { id: 'proyek', label: 'Proyek' },
  { id: 'ujian', label: 'Ujian' },
  { id: 'selesai', label: '✓ Selesai' },
];

function defaultDue(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setHours(23, 59, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function TasksTab({
  enrollmentId,
}: {
  enrollmentId?: string;
}) {
  const [tasks, setTasks] = useState<LearningTask[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [filter, setFilter] = useState('semua');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<LearningTask | null>(
    null,
  );
  const [form, setForm] = useState({
    title: '',
    type: 'tugas',
    courseId: '',
    dueDate: defaultDue(),
    description: '',
  });

  const refresh = useCallback(() => {
    api.listTasks().then(setTasks).catch(() => setTasks([]));
    api.listCourses(enrollmentId).then(setCourses).catch(() => setCourses([]));
  }, [enrollmentId]);

  useEffect(refresh, [refresh]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.createTask({
        title: form.title,
        type: form.type,
        courseId: form.courseId || undefined,
        dueDate: new Date(form.dueDate).toISOString(),
        description: form.description || undefined,
      });
      setForm({
        title: '',
        type: 'tugas',
        courseId: '',
        dueDate: defaultDue(),
        description: '',
      });
      setShowForm(false);
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (task: LearningTask) => {
    await api.updateTask(task.id, {
      status: task.status === 'selesai' ? 'pending' : 'selesai',
    });
    refresh();
  };

  const saveScore = async (task: LearningTask, raw: string) => {
    const score = raw === '' ? undefined : Number(raw);
    if (score !== undefined && (Number.isNaN(score) || score < 0 || score > 100))
      return;
    if (score !== undefined && score !== task.score) {
      await api.updateTask(task.id, { score });
      refresh();
    }
  };

  const confirmRemove = async () => {
    if (!pendingDelete) return;
    await api.deleteTask(pendingDelete.id);
    setPendingDelete(null);
    refresh();
  };

  const visible = tasks.filter((t) => {
    if (filter === 'semua') return t.status !== 'selesai';
    if (filter === 'selesai') return t.status === 'selesai';
    return t.type === filter && t.status !== 'selesai';
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                filter === f.id
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button onClick={() => setShowForm((s) => !s)} className={btnPrimary}>
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? 'Tutup' : 'Tambah'}
        </button>
      </div>

      {/* Form tambah */}
      {showForm && (
        <form onSubmit={handleSubmit} className={`${cardCls} space-y-3`}>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={inputCls}
              placeholder="Judul, cth: Laporan Praktikum Modul 3"
            />
            <div className="flex gap-2">
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className={`${selectCls} flex-1`}
              >
                {Object.entries(TASK_TYPE_META).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </select>
              <select
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                className={`${selectCls} flex-1`}
              >
                <option value="">Tanpa matkul</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                Deadline
              </label>
              <input
                type="datetime-local"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                Catatan (opsional)
              </label>
              <input
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className={inputCls}
                placeholder="Detail singkat..."
              />
            </div>
          </div>
          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className={btnGhost}
            >
              Batal
            </button>
            <button type="submit" disabled={saving} className={btnPrimary}>
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      )}

      {/* Daftar */}
      <div className="space-y-2.5">
        {visible.length === 0 && (
          <div className={cardCls}>
            <p className="text-center text-sm text-slate-400 dark:text-slate-500">
              {filter === 'selesai'
                ? 'Belum ada yang selesai — semangat! 💪'
                : 'Tidak ada item di kategori ini. Tambahkan tugas, praktikum, atau ujian dengan tombol Tambah.'}
            </p>
          </div>
        )}
        {visible.map((task) => {
          const meta = TASK_TYPE_META[task.type] ?? TASK_TYPE_META.tugas;
          const badge = deadlineBadge(task.dueDate);
          const done = task.status === 'selesai';
          return (
            <div
              key={task.id}
              className="group flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3.5 shadow-sm transition-colors hover:border-brand-200"
            >
              <button
                onClick={() => toggleStatus(task)}
                title={done ? 'Tandai belum selesai' : 'Tandai selesai'}
                className="shrink-0"
              >
                {done ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                ) : (
                  <Circle className="h-5 w-5 text-slate-300 dark:text-slate-600 hover:text-brand-500" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-sm font-bold ${
                    done ? 'text-slate-400 dark:text-slate-500 line-through' : 'text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {task.title}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.cls}`}
                  >
                    {meta.label}
                  </span>
                  {task.course && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: task.course.color }}
                    >
                      {task.course.name}
                    </span>
                  )}
                  <span>{fmtDateTime(task.dueDate)}</span>
                  {task.description && (
                    <span className="truncate text-slate-400 dark:text-slate-500">
                      · {task.description}
                    </span>
                  )}
                </div>
              </div>
              {!done && (
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${badge.cls}`}
                >
                  {badge.label}
                </span>
              )}
              <div className="flex shrink-0 items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={task.score ?? ''}
                  placeholder="Nilai"
                  onBlur={(e) => saveScore(task, e.target.value)}
                  title="Nilai 0-100 (terhubung ke IPK Tracker)"
                  className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1.5 text-center text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-brand-400"
                />
                <button
                  onClick={() => setPendingDelete(task)}
                  className="hidden rounded-lg p-1.5 text-slate-300 dark:text-slate-600 hover:text-rose-500 group-hover:block"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {pendingDelete && (
        <ConfirmDialog
          title="Hapus item ini?"
          description={
            <>
              <strong>{pendingDelete.title}</strong> akan dihapus permanen
              dari daftar tugas & ujian.
            </>
          }
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmRemove}
        />
      )}
    </div>
  );
}
