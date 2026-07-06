import { FormEvent, useEffect, useMemo, useState } from 'react';
import { BookmarkPlus, CheckCircle2, FolderPlus, Loader2, X } from 'lucide-react';
import { api } from '../api';
import type { Course, MaterialData } from '../types';

const NEW_CATEGORY = '__new__';

/** Judul default dari baris pertama konten (tanpa simbol markdown). */
function deriveTitle(content: string): string {
  const firstLine =
    content
      .split('\n')
      .map((line) => line.replace(/[#*>`_-]/g, '').trim())
      .find((line) => line.length > 0) ?? 'Catatan dari Cendekia';
  return firstLine.length > 70 ? `${firstLine.slice(0, 67)}...` : firstLine;
}

/**
 * Modal untuk menyimpan jawaban AI (dari Chat maupun Notebook)
 * menjadi materi di Learning Manager.
 */
export default function SaveToMaterialModal({
  content,
  source,
  onClose,
}: {
  content: string;
  source: 'chat' | 'notebook';
  onClose: () => void;
}) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [materials, setMaterials] = useState<MaterialData[]>([]);
  const [title, setTitle] = useState(() => deriveTitle(content));
  const [folder, setFolder] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listCourses().then(setCourses).catch(() => setCourses([]));
    api.listMaterials().then(setMaterials).catch(() => setMaterials([]));
  }, []);

  const customCategories = useMemo(
    () =>
      [...new Set(materials.map((m) => m.category).filter(Boolean))] as string[],
    [materials],
  );

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const courseId = folder.startsWith('course:')
        ? folder.slice(7)
        : undefined;
      const category =
        folder === NEW_CATEGORY
          ? newCategory.trim() || undefined
          : folder.startsWith('cat:')
            ? folder.slice(4)
            : undefined;
      await api.createMaterial({ title, content, courseId, category });
      setDone(true);
      window.setTimeout(onClose, 1200);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {done ? (
          <div className="flex flex-col items-center py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
            <p className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-100">
              Tersimpan ke Materi ✓
            </p>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              Buka Learning Manager → Materi untuk melihatnya
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-slate-50">
                <BookmarkPlus className="h-5 w-5 text-brand-600" />
                Simpan ke Materi
              </h3>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              Jawaban {source === 'notebook' ? 'Notebook' : 'Cendekia'} ini
              akan disimpan sebagai materi di Learning Manager.
            </p>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                  Judul Materi
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 outline-none transition-colors focus:border-brand-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                  Simpan ke Folder
                </label>
                <select
                  value={folder}
                  onChange={(e) => setFolder(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 outline-none transition-colors focus:border-brand-400"
                >
                  <option value="">📝 Catatan Umum</option>
                  {courses.map((c) => (
                    <option key={c.id} value={`course:${c.id}`}>
                      📘 {c.name}
                    </option>
                  ))}
                  {customCategories.map((cat) => (
                    <option key={cat} value={`cat:${cat}`}>
                      📁 {cat}
                    </option>
                  ))}
                  <option value={NEW_CATEGORY}>➕ Folder custom baru...</option>
                </select>
              </div>
              {folder === NEW_CATEGORY && (
                <div className="flex items-center gap-2">
                  <FolderPlus className="h-4 w-4 shrink-0 text-brand-600" />
                  <input
                    required
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none focus:border-brand-400"
                    placeholder="Nama folder baru"
                  />
                </div>
              )}

              <div className="max-h-28 overflow-y-auto rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {content.slice(0, 400)}
                {content.length > 400 && '...'}
              </div>

              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-blue-600 py-2.5 text-sm font-bold text-white shadow-md shadow-brand-500/25 transition-all hover:brightness-110 disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Materi
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
