import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../../api';
import type { LearningTask } from '../../types';
import {
  cardCls,
  deadlineBadge,
  fmtDateTime,
  localDateKey,
  TASK_TYPE_META,
} from './ui';

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/** Kalender bulanan + visualisasi deadline — ditampilkan di Dashboard. */
export default function CalendarSection() {
  const [tasks, setTasks] = useState<LearningTask[]>([]);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selected, setSelected] = useState(() => new Date());

  useEffect(() => {
    api.listTasks().then(setTasks).catch(() => setTasks([]));
  }, []);

  const tasksByDay = useMemo(() => {
    const map = new Map<string, LearningTask[]>();
    for (const task of tasks) {
      const key = localDateKey(new Date(task.dueDate));
      map.set(key, [...(map.get(key) ?? []), task]);
    }
    return map;
  }, [tasks]);

  // Grid bulan: Senin sebagai kolom pertama.
  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const list: (Date | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) list.push(new Date(year, month, d));
    return list;
  }, [cursor]);

  const todayId = localDateKey(new Date());
  const selectedKey = localDateKey(selected);
  const selectedTasks = tasksByDay.get(selectedKey) ?? [];

  const moveMonth = (delta: number) =>
    setCursor(
      (c) => new Date(c.getFullYear(), c.getMonth() + delta, 1),
    );

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Grid kalender */}
      <section className={`${cardCls} lg:col-span-2`}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">
            {MONTH_NAMES[cursor.getMonth()]} {cursor.getFullYear()}
          </h2>
          <div className="flex items-center gap-1">
            <button
              onClick={() => moveMonth(-1)}
              className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                const now = new Date();
                setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                setSelected(now);
              }}
              className="rounded-lg px-3 py-1.5 text-xs font-bold text-brand-600 hover:bg-brand-50"
            >
              Hari Ini
            </button>
            <button
              onClick={() => moveMonth(1)}
              className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
          {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
            <div
              key={d}
              className="py-1 text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500"
            >
              {d}
            </div>
          ))}
          {cells.map((date, i) => {
            if (!date) return <div key={`empty-${i}`} />;
            const key = localDateKey(date);
            const dayTasks = tasksByDay.get(key) ?? [];
            const isToday = key === todayId;
            const isSelected = key === selectedKey;
            return (
              <button
                key={key}
                onClick={() => setSelected(date)}
                className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-xl text-sm transition-colors ${
                  isSelected
                    ? 'bg-gradient-to-br from-brand-600 to-blue-600 font-bold text-white shadow-md shadow-brand-500/30'
                    : isToday
                      ? 'bg-brand-50 dark:bg-brand-500/15 font-bold text-brand-700 dark:text-brand-300 ring-1 ring-brand-300'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100'
                }`}
              >
                {date.getDate()}
                {dayTasks.length > 0 && (
                  <span className="flex gap-0.5">
                    {dayTasks.slice(0, 3).map((task, j) => (
                      <span
                        key={j}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: isSelected
                            ? '#fff'
                            : task.course?.color ?? '#0ea5e9',
                        }}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Detail hari terpilih */}
      <section className={cardCls}>
        <h3 className="text-[15px] font-extrabold text-slate-800 dark:text-slate-100">
          {selected.toLocaleDateString('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </h3>
        {selectedTasks.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400 dark:text-slate-500">
            Tidak ada deadline di tanggal ini.
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {selectedTasks.map((task) => {
              const meta = TASK_TYPE_META[task.type] ?? TASK_TYPE_META.tugas;
              const badge = deadlineBadge(task.dueDate);
              return (
                <li
                  key={task.id}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3.5 py-3"
                >
                  <p
                    className={`text-sm font-bold ${
                      task.status === 'selesai'
                        ? 'text-slate-400 dark:text-slate-500 line-through'
                        : 'text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {task.title}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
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
                    {task.status !== 'selesai' && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                    {fmtDateTime(task.dueDate)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
