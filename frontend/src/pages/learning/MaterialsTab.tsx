import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  BookMarked,
  BrainCircuit,
  ChevronRight,
  FileQuestion,
  Folder,
  FolderPlus,
  Loader2,
  NotebookText,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { api } from '../../api';
import ConfirmDialog from '../../components/ConfirmDialog';
import type { Course, MaterialData } from '../../types';
import { btnGhost, btnPrimary, cardCls, inputCls } from './ui';

type AiAction = 'ringkas' | 'kuis' | 'flashcard';

const AI_ACTIONS: { id: AiAction; label: string; icon: typeof Sparkles }[] = [
  { id: 'ringkas', label: 'Ringkas AI', icon: Sparkles },
  { id: 'kuis', label: 'Buat Kuis', icon: FileQuestion },
  { id: 'flashcard', label: 'Flashcard', icon: BrainCircuit },
];

// Folder terpilih: catatan umum, per-matkul, atau kategori custom.
type FolderId = 'general' | `course:${string}` | `cat:${string}`;

export default function MaterialsTab({
  enrollmentId,
}: {
  enrollmentId?: string;
}) {
  const [materials, setMaterials] = useState<MaterialData[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [folder, setFolder] = useState<FolderId | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', content: '' });
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{
    action: string;
    result: string;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<MaterialData | null>(
    null,
  );
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    try {
      setMaterials(await api.listMaterials());
    } catch {
      setMaterials([]);
    }
  }, []);

  useEffect(() => {
    refresh();
    api.listCourses(enrollmentId).then(setCourses).catch(() => setCourses([]));
  }, [refresh, enrollmentId]);

  const customCategories = useMemo(
    () =>
      [...new Set(materials.map((m) => m.category).filter(Boolean))] as string[],
    [materials],
  );

  const countFor = (id: FolderId) =>
    materials.filter((m) => matchFolder(m, id)).length;

  function matchFolder(m: MaterialData, id: FolderId): boolean {
    if (id === 'general') return !m.courseId && !m.category;
    if (id.startsWith('course:')) return m.courseId === id.slice(7);
    return m.category === id.slice(4);
  }

  const visibleMaterials = folder
    ? materials.filter((m) => matchFolder(m, folder))
    : [];

  const selected = materials.find((m) => m.id === selectedId) ?? null;

  const activeCourse = folder?.startsWith('course:')
    ? courses.find((c) => c.id === folder.slice(7))
    : undefined;
  const folderLabel =
    folder === 'general'
      ? 'Catatan Umum'
      : activeCourse?.name ?? (folder?.startsWith('cat:') ? folder.slice(4) : '');

  /** Payload courseId/category sesuai folder yang sedang dibuka. */
  const folderPayload = () => ({
    courseId: folder?.startsWith('course:') ? folder.slice(7) : null,
    category: folder?.startsWith('cat:') ? folder.slice(4) : null,
  });

  const openFolder = (id: FolderId) => {
    setFolder(id);
    setSelectedId(null);
    setForm({ title: '', content: '' });
    setAiResult(null);
    setNotice(null);
    setError(null);
  };

  const newCustomFolder = () => {
    const name = window.prompt(
      'Nama folder custom baru (cth: Beasiswa, TOEFL):',
    );
    if (name?.trim()) openFolder(`cat:${name.trim()}`);
  };

  const openNew = () => {
    setSelectedId(null);
    setForm({ title: '', content: '' });
    setAiResult(null);
    setNotice(null);
    setError(null);
  };

  const openMaterial = (material: MaterialData) => {
    setSelectedId(material.id);
    setForm({ title: material.title, content: material.content });
    setAiResult(null);
    setNotice(null);
    setError(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const { courseId, category } = folderPayload();
      if (selectedId) {
        await api.updateMaterial(selectedId, {
          title: form.title,
          content: form.content,
          courseId,
          category,
        });
        setNotice('Materi tersimpan ✓');
      } else {
        const created = await api.createMaterial({
          title: form.title,
          content: form.content,
          courseId: courseId ?? undefined,
          category: category ?? undefined,
        });
        setSelectedId(created.id);
        setNotice('Materi baru tersimpan ✓');
      }
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    await api.deleteMaterial(pendingDelete.id);
    if (pendingDelete.id === selectedId) openNew();
    setPendingDelete(null);
    refresh();
  };

  const runAi = async (action: AiAction) => {
    if (!selectedId) return;
    setAiLoading(action);
    setAiResult(null);
    setError(null);
    try {
      const res = await api.enrichMaterial(selectedId, action);
      setAiResult(res);
      if (action === 'ringkas') refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAiLoading(null);
    }
  };

  const handleUploadFile = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const { courseId, category } = folderPayload();
      const created = await api.uploadMaterial(file, {
        courseId: courseId ?? undefined,
        category: category ?? undefined,
      });
      await refresh();
      openMaterial(created);
      setNotice(`Dokumen "${created.title}" berhasil dijadikan materi ✓`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  // ================= Tampilan 1: grid kartu folder =================
  if (!folder) {
    const folderCards = [
      {
        id: 'general' as FolderId,
        label: 'Catatan Umum',
        sub: 'Catatan lepas di luar mata kuliah',
        icon: NotebookText,
        color: '#64748b',
      },
      ...courses.map((c) => ({
        id: `course:${c.id}` as FolderId,
        label: c.name,
        sub: `${c.code ? `${c.code} · ` : ''}${c.sks} SKS`,
        icon: BookMarked,
        color: c.color,
      })),
      ...customCategories.map((cat) => ({
        id: `cat:${cat}` as FolderId,
        label: cat,
        sub: 'Folder custom',
        icon: Folder,
        color: '#f59e0b',
      })),
    ];

    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Materi terisolasi per folder — pilih mata kuliah, Catatan Umum, atau
          folder custom-mu.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {folderCards.map((card) => (
            <button
              key={card.id}
              onClick={() => openFolder(card.id)}
              className={`${cardCls} group flex items-center gap-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md`}
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-md"
                style={{ backgroundColor: card.color }}
              >
                <card.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-slate-800 dark:text-slate-100">
                  {card.label}
                </p>
                <p className="truncate text-xs text-slate-400 dark:text-slate-500">{card.sub}</p>
                <p className="mt-0.5 text-[11px] font-bold text-brand-600">
                  {countFor(card.id)} materi
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600 group-hover:text-brand-500" />
            </button>
          ))}

          {/* Buat folder custom */}
          <button
            onClick={newCustomFolder}
            className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-white/50 p-5 text-sm font-bold text-slate-400 dark:text-slate-500 transition-colors hover:border-brand-400 hover:text-brand-600"
          >
            <FolderPlus className="h-5 w-5" />
            Folder Custom Baru
          </button>
        </div>
      </div>
    );
  }

  // ================= Tampilan 2: isi folder (terisolasi) =================
  return (
    <div className="space-y-4">
      {/* Header folder */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setFolder(null)}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:bg-white hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Semua Folder
        </button>
        <span className="text-slate-300 dark:text-slate-600">/</span>
        <div className="flex items-center gap-2">
          {activeCourse && (
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: activeCourse.color }}
            />
          )}
          <h2 className="text-[15px] font-extrabold text-slate-800 dark:text-slate-100">
            {folderLabel}
          </h2>
          <span className="rounded-full bg-brand-100 dark:bg-brand-500/20 px-2 py-0.5 text-[10px] font-bold text-brand-700 dark:text-brand-300">
            {visibleMaterials.length} materi
          </span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Daftar materi dalam folder */}
        <section className="space-y-2.5">
          <button onClick={openNew} className={`${btnPrimary} w-full`}>
            <Plus className="h-4 w-4" />
            Materi Baru
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".pdf,.txt,.md"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleUploadFile(file);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => fileInput.current?.click()}
            disabled={uploading}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white dark:bg-slate-900 py-2.5 text-[13px] font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:border-brand-400 hover:text-brand-600 disabled:opacity-50"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Mengekstrak teks...
              </>
            ) : (
              <>
                <UploadCloud className="h-4 w-4" />
                Upload Dokumen (.pdf .txt .md)
              </>
            )}
          </button>
          {visibleMaterials.length === 0 && (
            <div className={cardCls}>
              <p className="text-center text-sm text-slate-400 dark:text-slate-500">
                Folder ini masih kosong — tulis materi baru atau upload
                dokumen.
              </p>
            </div>
          )}
          {visibleMaterials.map((material) => (
            <button
              key={material.id}
              onClick={() => openMaterial(material)}
              className={`group flex w-full items-start gap-2.5 rounded-2xl border p-3.5 text-left shadow-sm transition-colors ${
                material.id === selectedId
                  ? 'border-brand-400 bg-brand-50/60 dark:bg-brand-500/10'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-brand-200'
              }`}
            >
              <BookMarked
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  material.id === selectedId
                    ? 'text-brand-600'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                  {material.title}
                </p>
                {material.summary && (
                  <span className="mt-1 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                    ✨ Ada ringkasan
                  </span>
                )}
              </div>
              <Trash2
                onClick={(e) => {
                  e.stopPropagation();
                  setPendingDelete(material);
                }}
                className="hidden h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600 hover:text-rose-500 group-hover:block"
              />
            </button>
          ))}
        </section>

        {/* Editor + AI */}
        <section className="space-y-4 lg:col-span-2">
          <form onSubmit={handleSave} className={`${cardCls} space-y-3`}>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={inputCls}
              placeholder={`Judul materi untuk folder "${folderLabel}"`}
            />
            <textarea
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={10}
              className={`${inputCls} min-h-[220px] font-mono text-[13px] leading-relaxed`}
              placeholder="Tempel atau tulis isi materi di sini (mendukung teks panjang)..."
            />
            {notice && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
                {notice}
              </p>
            )}
            {error && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {AI_ACTIONS.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    disabled={!selectedId || aiLoading !== null}
                    onClick={() => runAi(action.id)}
                    title={
                      selectedId
                        ? undefined
                        : 'Simpan materi dulu untuk memakai fitur AI'
                    }
                    className={btnGhost}
                  >
                    {aiLoading === action.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <action.icon className="h-4 w-4 text-blue-600" />
                    )}
                    {action.label}
                  </button>
                ))}
              </div>
              <button type="submit" disabled={saving} className={btnPrimary}>
                {saving ? 'Menyimpan...' : 'Simpan Materi'}
              </button>
            </div>
          </form>

          {/* Ringkasan tersimpan */}
          {selected?.summary && !aiResult && (
            <div className={cardCls}>
              <h4 className="flex items-center gap-2 text-sm font-extrabold text-blue-700">
                <Sparkles className="h-4 w-4" />
                Ringkasan AI
              </h4>
              <div className="prose prose-sm mt-2 max-w-none prose-slate dark:prose-invert">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {selected.summary}
                </ReactMarkdown>
              </div>
            </div>
          )}

          {/* Hasil AI terbaru */}
          {aiResult && (
            <div className={cardCls}>
              <h4 className="flex items-center gap-2 text-sm font-extrabold text-blue-700">
                <Sparkles className="h-4 w-4" />
                {aiResult.action === 'ringkas'
                  ? 'Ringkasan AI (tersimpan di materi)'
                  : aiResult.action === 'kuis'
                    ? 'Kuis dari Materi'
                    : 'Flashcard Belajar'}
              </h4>
              <div className="prose prose-sm mt-2 max-w-none prose-slate dark:prose-invert">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {aiResult.result}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </section>
      </div>

      {pendingDelete && (
        <ConfirmDialog
          title="Hapus materi?"
          description={
            <>
              <strong>{pendingDelete.title}</strong> akan dihapus permanen
              dari folder ini.
            </>
          }
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
