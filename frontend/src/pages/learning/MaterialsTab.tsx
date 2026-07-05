import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  BookMarked,
  BrainCircuit,
  Database,
  FileQuestion,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { api } from '../../api';
import type { Course, MaterialData } from '../../types';
import { btnGhost, btnPrimary, cardCls, inputCls, selectCls } from './ui';

type AiAction = 'ringkas' | 'kuis' | 'flashcard';

const AI_ACTIONS: {
  id: AiAction;
  label: string;
  icon: typeof Sparkles;
}[] = [
  { id: 'ringkas', label: 'Ringkas AI', icon: Sparkles },
  { id: 'kuis', label: 'Buat Kuis', icon: FileQuestion },
  { id: 'flashcard', label: 'Flashcard', icon: BrainCircuit },
];

export default function MaterialsTab() {
  const [materials, setMaterials] = useState<MaterialData[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', content: '', courseId: '' });
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{
    action: string;
    result: string;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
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
    api.listCourses().then(setCourses).catch(() => setCourses([]));
  }, [refresh]);

  const selected = materials.find((m) => m.id === selectedId) ?? null;

  const openNew = () => {
    setSelectedId(null);
    setForm({ title: '', content: '', courseId: '' });
    setAiResult(null);
    setNotice(null);
    setError(null);
  };

  const openMaterial = (material: MaterialData) => {
    setSelectedId(material.id);
    setForm({
      title: material.title,
      content: material.content,
      courseId: material.courseId ?? '',
    });
    setAiResult(null);
    setNotice(null);
    setError(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: form.title,
        content: form.content,
        courseId: form.courseId || undefined,
      };
      if (selectedId) {
        await api.updateMaterial(selectedId, payload);
        setNotice('Materi tersimpan ✓');
      } else {
        const created = await api.createMaterial(payload);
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

  const handleDelete = async (material: MaterialData) => {
    if (!window.confirm(`Hapus materi "${material.title}"?`)) return;
    await api.deleteMaterial(material.id);
    if (material.id === selectedId) openNew();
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
      const created = await api.uploadMaterial(file, form.courseId || undefined);
      await refresh();
      openMaterial(created);
      setNotice(`Dokumen "${created.title}" berhasil dijadikan materi ✓`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const sendToKnowledge = async () => {
    if (!selectedId) return;
    setAiLoading('knowledge');
    setError(null);
    try {
      await api.materialToKnowledge(selectedId);
      setNotice(
        'Materi berhasil dikirim ke Notebook RAG — tanyakan isinya di halaman Notebook ✓',
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAiLoading(null);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* Daftar materi */}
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
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white py-2.5 text-[13px] font-semibold text-slate-500 transition-colors hover:border-brand-400 hover:text-brand-600 disabled:opacity-50"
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
        {materials.length === 0 && (
          <div className={cardCls}>
            <p className="text-center text-sm text-slate-400">
              Simpan catatan & materi kuliahmu di sini, lalu perkaya dengan AI.
            </p>
          </div>
        )}
        {materials.map((material) => (
          <button
            key={material.id}
            onClick={() => openMaterial(material)}
            className={`group flex w-full items-start gap-2.5 rounded-2xl border p-3.5 text-left shadow-sm transition-colors ${
              material.id === selectedId
                ? 'border-brand-400 bg-brand-50/60'
                : 'border-slate-200 bg-white hover:border-brand-200'
            }`}
          >
            <BookMarked
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                material.id === selectedId
                  ? 'text-brand-600'
                  : 'text-slate-400'
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-800">
                {material.title}
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                {material.course && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: material.course.color }}
                  >
                    {material.course.name}
                  </span>
                )}
                {material.summary && (
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                    ✨ Ada ringkasan
                  </span>
                )}
              </div>
            </div>
            <Trash2
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(material);
              }}
              className="hidden h-4 w-4 shrink-0 text-slate-300 hover:text-rose-500 group-hover:block"
            />
          </button>
        ))}
      </section>

      {/* Editor + AI */}
      <section className="space-y-4 lg:col-span-2">
        <form onSubmit={handleSave} className={`${cardCls} space-y-3`}>
          <div className="flex flex-wrap gap-3">
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={`${inputCls} flex-1`}
              placeholder="Judul materi, cth: Struktur Data — Linked List"
            />
            <select
              value={form.courseId}
              onChange={(e) => setForm({ ...form, courseId: e.target.value })}
              className={selectCls}
            >
              <option value="">Tanpa matkul</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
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
              <button
                type="button"
                disabled={!selectedId || aiLoading !== null}
                onClick={sendToKnowledge}
                title="Embed materi ini sebagai sumber di Notebook RAG"
                className={btnGhost}
              >
                {aiLoading === 'knowledge' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Database className="h-4 w-4 text-emerald-600" />
                )}
                Kirim ke Notebook
              </button>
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
            <div className="prose prose-sm mt-2 max-w-none prose-slate">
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
            <div className="prose prose-sm mt-2 max-w-none prose-slate">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {aiResult.result}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
