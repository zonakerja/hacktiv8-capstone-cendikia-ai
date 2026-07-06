import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Loader2,
  Plus,
  RotateCcw,
  Settings2,
  Trash2,
  TrendingUp,
  Wand2,
  X,
} from 'lucide-react';
import { api } from '../../api';
import type { GpaData, GradeComponentData, GradeScaleItem } from '../../types';
import {
  btnGhost,
  btnPrimary,
  cardCls,
  COMPONENT_SOURCES,
  inputCls,
  selectCls,
} from './ui';

const TEMPLATE: GradeComponentData[] = [
  { name: 'Kehadiran', weight: 10, source: 'kehadiran' },
  { name: 'Tugas', weight: 20, source: 'tugas' },
  { name: 'Praktikum', weight: 20, source: 'praktikum' },
  { name: 'UTS', weight: 25, source: 'manual', score: undefined },
  { name: 'UAS', weight: 25, source: 'manual', score: undefined },
];

const LETTER_CLS: Record<string, string> = {
  A: 'bg-emerald-100 text-emerald-700',
  AB: 'bg-teal-100 text-teal-700',
  B: 'bg-sky-100 text-sky-700',
  BC: 'bg-amber-100 text-amber-700',
  C: 'bg-orange-100 text-orange-700',
  D: 'bg-rose-100 text-rose-700',
  E: 'bg-rose-600 text-white',
};

export default function GpaTab({ enrollmentId }: { enrollmentId?: string }) {
  const [gpa, setGpa] = useState<GpaData | null>(null);
  const [edits, setEdits] = useState<Record<string, GradeComponentData[]>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Editor skala nilai
  const [scaleOpen, setScaleOpen] = useState(false);
  const [scaleRows, setScaleRows] = useState<GradeScaleItem[]>([]);
  const [scaleIsCustom, setScaleIsCustom] = useState(false);
  const [scaleSaving, setScaleSaving] = useState(false);
  const [scaleError, setScaleError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.getGpa(enrollmentId);
      setGpa(data);
      const initial: Record<string, GradeComponentData[]> = {};
      for (const course of data.courses) {
        initial[course.id] = course.components.map((c) => ({
          name: c.name,
          weight: c.weight,
          source: c.source,
          score: c.auto ? undefined : c.score ?? undefined,
        }));
      }
      setEdits(initial);
    } catch {
      setGpa(null);
    }
  }, [enrollmentId]);

  useEffect(() => {
    load();
  }, [load]);

  if (!gpa) {
    return (
      <p className="py-10 text-center text-sm text-slate-400 dark:text-slate-500">
        Memuat data IPK...
      </p>
    );
  }

  const updateRow = (
    courseId: string,
    index: number,
    patch: Partial<GradeComponentData>,
  ) => {
    setEdits((prev) => ({
      ...prev,
      [courseId]: prev[courseId].map((c, i) =>
        i === index ? { ...c, ...patch } : c,
      ),
    }));
  };

  const save = async (courseId: string) => {
    setSavingId(courseId);
    setError(null);
    try {
      const components = (edits[courseId] ?? []).map((c) => ({
        name: c.name,
        weight: Number(c.weight) || 0,
        source: c.source,
        score:
          c.source === 'manual' && c.score !== undefined && c.score !== null
            ? Number(c.score)
            : undefined,
      }));
      await api.setComponents(courseId, components);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingId(null);
    }
  };

  // ---------- Skala nilai ----------

  const openScaleEditor = async () => {
    try {
      const data = await api.getGradeScale();
      setScaleRows(data.scale.map((s) => ({ ...s })));
      setScaleIsCustom(data.isCustom);
      setScaleError(null);
      setScaleOpen(true);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const saveScale = async () => {
    setScaleSaving(true);
    setScaleError(null);
    try {
      const cleaned = scaleRows.map((r) => ({
        letter: r.letter.trim().toUpperCase(),
        min: Number(r.min),
        point: Number(r.point),
      }));
      if (cleaned.some((r) => !r.letter)) {
        throw new Error('Huruf mutu tidak boleh kosong');
      }
      await api.setGradeScale(cleaned);
      setScaleOpen(false);
      await load();
    } catch (err) {
      setScaleError((err as Error).message);
    } finally {
      setScaleSaving(false);
    }
  };

  const resetScale = async () => {
    setScaleSaving(true);
    setScaleError(null);
    try {
      const data = await api.resetGradeScale();
      setScaleRows(data.scale.map((s) => ({ ...s })));
      setScaleIsCustom(false);
      await load();
    } catch (err) {
      setScaleError((err as Error).message);
    } finally {
      setScaleSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header IPK */}
      <section className="rounded-3xl bg-gradient-to-br from-brand-600 via-blue-600 to-cyan-500 p-6 text-white shadow-xl shadow-brand-500/25">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <TrendingUp className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white/70">
                Indeks Prestasi Kumulatif
              </p>
              <p className="text-4xl font-extrabold tracking-tight">
                {gpa.ipk !== null ? gpa.ipk.toFixed(2) : '—'}
                <span className="ml-1 text-lg font-bold text-white/60">
                  / 4.00
                </span>
              </p>
            </div>
          </div>
          <div className="ml-auto text-right">
            <p className="text-sm font-semibold text-white/80">
              {gpa.gradedSks} dari {gpa.totalSks} SKS sudah ternilai
            </p>
            <div className="mt-1.5 flex flex-wrap justify-end gap-1">
              {gpa.scale.map((s) => (
                <span
                  key={`${s.letter}-${s.min}`}
                  className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold"
                  title={`≥ ${s.min} → bobot ${s.point}`}
                >
                  {s.letter} ≥ {s.min}
                </span>
              ))}
            </div>
            <button
              onClick={openScaleEditor}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-bold backdrop-blur transition-colors hover:bg-white/30"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Atur Skala Nilai
            </button>
          </div>
        </div>
      </section>

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </p>
      )}

      {gpa.courses.length === 0 && (
        <div className={cardCls}>
          <p className="text-center text-sm text-slate-400 dark:text-slate-500">
            Tambahkan mata kuliah di tab{' '}
            <span className="font-bold text-brand-600">Jadwal</span>, lalu susun
            komponen penilaiannya di sini.
          </p>
        </div>
      )}

      {/* Per mata kuliah */}
      {gpa.courses.map((course) => {
        const rows = edits[course.id] ?? [];
        const totalWeight = rows.reduce(
          (a, c) => a + (Number(c.weight) || 0),
          0,
        );
        return (
          <section key={course.id} className={cardCls}>
            <div className="flex flex-wrap items-center gap-3">
              <span
                className="h-9 w-1.5 rounded-full"
                style={{ backgroundColor: course.color }}
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[15px] font-extrabold text-slate-800 dark:text-slate-100">
                  {course.name}
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {course.code && `${course.code} · `}
                  {course.sks} SKS
                  {course.attendanceRate !== null &&
                    ` · Kehadiran ${course.attendanceRate}%`}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                {course.finalScore !== null && (
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                    Nilai akhir:{' '}
                    <span className="text-slate-900 dark:text-slate-50">{course.finalScore}</span>
                  </p>
                )}
                {course.letter && (
                  <span
                    className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm font-extrabold ${
                      LETTER_CLS[course.letter] ?? 'bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Award className="h-3.5 w-3.5" />
                    {course.letter}
                  </span>
                )}
              </div>
            </div>

            {/* Editor komponen */}
            <div className="mt-4 space-y-2">
              {rows.map((row, i) => {
                const computed = course.components.find(
                  (c) => c.name === row.name && c.source === row.source,
                );
                return (
                  <div
                    key={i}
                    className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2"
                  >
                    <input
                      value={row.name}
                      onChange={(e) =>
                        updateRow(course.id, i, { name: e.target.value })
                      }
                      className={`${inputCls} !w-40 !py-1.5 text-xs font-bold`}
                      placeholder="Nama komponen"
                    />
                    <select
                      value={row.source}
                      onChange={(e) =>
                        updateRow(course.id, i, { source: e.target.value })
                      }
                      className={`${selectCls} !py-1.5 text-xs`}
                    >
                      {COMPONENT_SOURCES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.weight}
                        onChange={(e) =>
                          updateRow(course.id, i, {
                            weight: Number(e.target.value),
                          })
                        }
                        className={`${inputCls} !w-20 !py-1.5 text-center text-xs font-bold`}
                      />
                      <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                        %
                      </span>
                    </div>
                    {row.source === 'manual' ? (
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.score ?? ''}
                        onChange={(e) =>
                          updateRow(course.id, i, {
                            score:
                              e.target.value === ''
                                ? undefined
                                : Number(e.target.value),
                          })
                        }
                        placeholder="Nilai"
                        className={`${inputCls} !w-20 !py-1.5 text-center text-xs font-bold`}
                      />
                    ) : (
                      <span
                        className="w-20 rounded-xl bg-blue-100 px-2 py-1.5 text-center text-xs font-extrabold text-blue-700"
                        title="Dihitung otomatis"
                      >
                        {computed?.score ?? '—'}
                      </span>
                    )}
                    <button
                      onClick={() =>
                        setEdits((prev) => ({
                          ...prev,
                          [course.id]: prev[course.id].filter(
                            (_, j) => j !== i,
                          ),
                        }))
                      }
                      className="ml-auto rounded-lg p-1.5 text-slate-300 dark:text-slate-600 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={() =>
                  setEdits((prev) => ({
                    ...prev,
                    [course.id]: [
                      ...(prev[course.id] ?? []),
                      { name: '', weight: 10, source: 'manual' },
                    ],
                  }))
                }
                className={`${btnGhost} !px-3 !py-2 text-xs`}
              >
                <Plus className="h-3.5 w-3.5" />
                Komponen
              </button>
              {rows.length === 0 && (
                <button
                  onClick={() =>
                    setEdits((prev) => ({
                      ...prev,
                      [course.id]: TEMPLATE.map((t) => ({ ...t })),
                    }))
                  }
                  className={`${btnGhost} !px-3 !py-2 text-xs`}
                >
                  <Wand2 className="h-3.5 w-3.5 text-blue-600" />
                  Gunakan Template Standar
                </button>
              )}
              <span
                className={`text-xs font-bold ${
                  totalWeight === 100 ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                Total bobot: {totalWeight}%
                {totalWeight !== 100 && ' (idealnya 100%)'}
              </span>
              <button
                onClick={() => save(course.id)}
                disabled={savingId === course.id}
                className={`${btnPrimary} ml-auto !px-4 !py-2 text-xs`}
              >
                {savingId === course.id && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Simpan Komponen
              </button>
            </div>
          </section>
        );
      })}

      {/* Modal editor skala nilai */}
      {scaleOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setScaleOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
                Skala Nilai
              </h3>
              <button
                onClick={() => setScaleOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400 dark:text-slate-500">
              Atur rentang nilai angka, huruf mutu, dan bobotnya. Rentang tiap
              huruf berlaku dari nilai minimumnya hingga batas huruf di
              atasnya.
              {scaleIsCustom && ' (Sedang memakai skala kustom)'}
            </p>

            <div className="mt-4">
              <div className="grid grid-cols-[1fr_1fr_1fr_2rem] gap-2 px-1 pb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                <span>Huruf</span>
                <span>Nilai Minimum</span>
                <span>Bobot (0-4)</span>
                <span />
              </div>
              <div className="space-y-2">
                {scaleRows.map((row, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-[1fr_1fr_1fr_2rem] items-center gap-2"
                  >
                    <input
                      value={row.letter}
                      onChange={(e) =>
                        setScaleRows((rows) =>
                          rows.map((r, j) =>
                            j === i ? { ...r, letter: e.target.value } : r,
                          ),
                        )
                      }
                      className={`${inputCls} !py-2 text-center text-sm font-extrabold`}
                      placeholder="A"
                      maxLength={4}
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={row.min}
                      onChange={(e) =>
                        setScaleRows((rows) =>
                          rows.map((r, j) =>
                            j === i ? { ...r, min: Number(e.target.value) } : r,
                          ),
                        )
                      }
                      className={`${inputCls} !py-2 text-center text-sm font-bold`}
                    />
                    <input
                      type="number"
                      min={0}
                      max={4}
                      step={0.1}
                      value={row.point}
                      onChange={(e) =>
                        setScaleRows((rows) =>
                          rows.map((r, j) =>
                            j === i
                              ? { ...r, point: Number(e.target.value) }
                              : r,
                          ),
                        )
                      }
                      className={`${inputCls} !py-2 text-center text-sm font-bold`}
                    />
                    <button
                      onClick={() =>
                        setScaleRows((rows) => rows.filter((_, j) => j !== i))
                      }
                      disabled={scaleRows.length <= 2}
                      className="rounded-lg p-1.5 text-slate-300 dark:text-slate-600 hover:text-rose-500 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={() =>
                  setScaleRows((rows) => [
                    ...rows,
                    { letter: '', min: 0, point: 0 },
                  ])
                }
                className={`${btnGhost} mt-3 !px-3 !py-2 text-xs`}
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Tingkat
              </button>
            </div>

            {scaleError && (
              <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                {scaleError}
              </p>
            )}

            <div className="mt-5 flex items-center justify-between gap-2">
              <button
                onClick={resetScale}
                disabled={scaleSaving}
                className={`${btnGhost} !px-3 text-xs`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Default
              </button>
              <div className="flex gap-2">
                <button onClick={() => setScaleOpen(false)} className={btnGhost}>
                  Batal
                </button>
                <button
                  onClick={saveScale}
                  disabled={scaleSaving}
                  className={btnPrimary}
                >
                  {scaleSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simpan Skala
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
