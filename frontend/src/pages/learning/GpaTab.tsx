import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Loader2,
  Plus,
  Trash2,
  TrendingUp,
  Wand2,
} from 'lucide-react';
import { api } from '../../api';
import type { GpaData, GradeComponentData } from '../../types';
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

export default function GpaTab() {
  const [gpa, setGpa] = useState<GpaData | null>(null);
  const [edits, setEdits] = useState<Record<string, GradeComponentData[]>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.getGpa();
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
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!gpa) {
    return (
      <p className="py-10 text-center text-sm text-slate-400">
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

  return (
    <div className="space-y-6">
      {/* Header IPK */}
      <section className="rounded-3xl bg-gradient-to-br from-brand-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl shadow-brand-500/25">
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
                  key={s.letter}
                  className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold"
                  title={`≥ ${s.min}`}
                >
                  {s.letter} ≥ {s.min}
                </span>
              ))}
            </div>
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
          <p className="text-center text-sm text-slate-400">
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
                <h3 className="truncate text-[15px] font-extrabold text-slate-800">
                  {course.name}
                </h3>
                <p className="text-xs text-slate-400">
                  {course.code && `${course.code} · `}
                  {course.sks} SKS
                  {course.attendanceRate !== null &&
                    ` · Kehadiran ${course.attendanceRate}%`}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                {course.finalScore !== null && (
                  <p className="text-sm font-bold text-slate-600">
                    Nilai akhir:{' '}
                    <span className="text-slate-900">{course.finalScore}</span>
                  </p>
                )}
                {course.letter && (
                  <span
                    className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm font-extrabold ${
                      LETTER_CLS[course.letter] ?? 'bg-slate-100 text-slate-600'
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
                    className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2"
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
                      <span className="text-xs font-bold text-slate-400">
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
                        className="w-20 rounded-xl bg-violet-100 px-2 py-1.5 text-center text-xs font-extrabold text-violet-700"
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
                      className="ml-auto rounded-lg p-1.5 text-slate-300 hover:text-rose-500"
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
                  <Wand2 className="h-3.5 w-3.5 text-violet-600" />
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
    </div>
  );
}
