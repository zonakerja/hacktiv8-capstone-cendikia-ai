import { useCallback, useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, Trash2 } from 'lucide-react';
import { api } from '../../api';
import ConfirmDialog from '../../components/ConfirmDialog';
import type { AttendanceRecord, Course } from '../../types';
import {
  ATTENDANCE_META,
  cardCls,
  fmtDate,
  inputCls,
  selectCls,
  todayKey,
} from './ui';

export default function AttendanceTab({
  enrollmentId,
}: {
  enrollmentId?: string;
}) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState<string>('');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [date, setDate] = useState(todayKey());
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AttendanceRecord | null>(
    null,
  );

  useEffect(() => {
    api
      .listCourses(enrollmentId)
      .then((list) => {
        setCourses(list);
        if (list.length > 0) setCourseId((prev) => prev || list[0].id);
      })
      .catch(() => setCourses([]));
  }, [enrollmentId]);

  const refresh = useCallback(() => {
    if (!courseId) return;
    api
      .listAttendance(courseId)
      .then(setRecords)
      .catch(() => setRecords([]));
  }, [courseId]);

  useEffect(refresh, [refresh]);

  const stats = useMemo(() => {
    const total = records.length;
    const counts: Record<string, number> = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
    for (const r of records) counts[r.status] = (counts[r.status] ?? 0) + 1;
    return {
      total,
      counts,
      rate: total > 0 ? Math.round((counts.hadir / total) * 1000) / 10 : null,
    };
  }, [records]);

  const record = async (status: string) => {
    if (!courseId) return;
    setError(null);
    try {
      await api.upsertAttendance({
        courseId,
        date,
        status,
        note: note || undefined,
      });
      setNote('');
      refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const confirmRemove = async () => {
    if (!pendingDelete) return;
    await api.deleteAttendance(pendingDelete.id);
    setPendingDelete(null);
    refresh();
  };

  const activeCourse = courses.find((c) => c.id === courseId);

  if (courses.length === 0) {
    return (
      <div className={cardCls}>
        <p className="text-center text-sm text-slate-400 dark:text-slate-500">
          Tambahkan mata kuliah dulu di tab{' '}
          <span className="font-bold text-brand-600">Jadwal</span> untuk mulai
          mencatat kehadiran.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Pilih matkul + statistik */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className={`${cardCls} lg:col-span-2`}>
          <div className="flex flex-wrap items-center gap-3">
            <ClipboardCheck className="h-5 w-5 text-brand-600" />
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className={`${selectCls} flex-1`}
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                Tanggal pertemuan
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                Catatan (opsional)
              </label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={inputCls}
                placeholder="cth: kuliah pengganti"
              />
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-2">
            {Object.entries(ATTENDANCE_META).map(([status, meta]) => (
              <button
                key={status}
                onClick={() => record(status)}
                className={`rounded-xl px-5 py-2.5 text-sm font-bold transition-all hover:brightness-95 active:scale-[0.97] ${meta.cls}`}
              >
                {meta.label}
              </button>
            ))}
          </div>
          {error && (
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error}
            </p>
          )}
          <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
            Satu catatan per matkul per tanggal — klik status lain di tanggal
            yang sama untuk mengubahnya. Kehadiran otomatis masuk komponen
            nilai "Kehadiran" di IPK Tracker.
          </p>
        </section>

        <section className={cardCls}>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Tingkat Kehadiran
          </p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
            {stats.rate !== null ? `${stats.rate}%` : '—'}
          </p>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-950">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all"
              style={{ width: `${stats.rate ?? 0}%` }}
            />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            {Object.entries(ATTENDANCE_META).map(([status, meta]) => (
              <div
                key={status}
                className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5"
              >
                <span className="font-semibold text-slate-500 dark:text-slate-400">
                  {meta.label}
                </span>
                <span className="font-extrabold text-slate-800 dark:text-slate-100">
                  {stats.counts[status] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Riwayat */}
      <section className={cardCls}>
        <h3 className="text-[15px] font-extrabold text-slate-800 dark:text-slate-100">
          Riwayat Kehadiran{activeCourse ? ` — ${activeCourse.name}` : ''}
        </h3>
        {records.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400 dark:text-slate-500">
            Belum ada catatan kehadiran untuk mata kuliah ini.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {records.map((r) => {
              const meta = ATTENDANCE_META[r.status] ?? ATTENDANCE_META.hadir;
              return (
                <li
                  key={r.id}
                  className="group flex items-center gap-3 py-2.5"
                >
                  <span
                    className={`w-16 shrink-0 rounded-full px-2 py-1 text-center text-[11px] font-bold ${meta.cls}`}
                  >
                    {meta.label}
                  </span>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {fmtDate(r.date)}
                  </span>
                  {r.note && (
                    <span className="truncate text-xs text-slate-400 dark:text-slate-500">
                      · {r.note}
                    </span>
                  )}
                  <button
                    onClick={() => setPendingDelete(r)}
                    className="ml-auto hidden rounded-lg p-1.5 text-slate-300 dark:text-slate-600 hover:text-rose-500 group-hover:block"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {pendingDelete && (
        <ConfirmDialog
          title="Hapus catatan kehadiran?"
          description={
            <>
              Catatan kehadiran tanggal{' '}
              <strong>{fmtDate(pendingDelete.date)}</strong> akan dihapus
              permanen.
            </>
          }
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmRemove}
        />
      )}
    </div>
  );
}
