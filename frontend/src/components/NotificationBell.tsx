import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlarmClock,
  Bell,
  BookOpen,
  CalendarClock,
  Dumbbell,
  FlaskConical,
  GraduationCap,
  ListTodo,
} from 'lucide-react';
import { api } from '../api';
import type { DashboardData, LearningTask } from '../types';

interface Reminder {
  id: string;
  icon: typeof Bell;
  title: string;
  detail: string;
  tone: 'danger' | 'warning' | 'info';
  order: number;
}

const TASK_ICON: Record<string, typeof ListTodo> = {
  tugas: ListTodo,
  praktikum: FlaskConical,
  kuis: BookOpen,
  proyek: BookOpen,
  ujian: GraduationCap,
};

const TONE_CLS: Record<Reminder['tone'], string> = {
  danger: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
  warning:
    'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  info: 'bg-brand-100 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300',
};

const DAY_MS = 86_400_000;
const DISMISS_KEY = 'cendekia:reminders-seen';

function daysUntil(dateStr: string): number {
  const now = new Date();
  const due = new Date(dateStr);
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const b = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  return Math.round((b.getTime() - a.getTime()) / DAY_MS);
}

/**
 * Susun pengingat dari deadline tugas/praktikum/ujian (≤ 7 hari atau
 * terlambat) + jadwal & aktivitas hari ini.
 */
function buildReminders(
  tasks: LearningTask[],
  dashboard: DashboardData | null,
): Reminder[] {
  const reminders: Reminder[] = [];
  const now = new Date();

  for (const task of tasks) {
    if (task.status === 'selesai') continue;
    const diff = daysUntil(task.dueDate);
    if (diff > 7) continue;
    const overdue = new Date(task.dueDate) < now;
    const icon = TASK_ICON[task.type] ?? ListTodo;
    let detail: string;
    let tone: Reminder['tone'];
    let order: number;
    if (overdue) {
      detail = `Terlambat · ${task.course?.name ?? 'Tanpa matkul'}`;
      tone = 'danger';
      order = 0;
    } else if (diff === 0) {
      detail = `Jatuh tempo hari ini · ${task.course?.name ?? 'Tanpa matkul'}`;
      tone = 'danger';
      order = 1;
    } else if (diff === 1) {
      detail = `Besok · ${task.course?.name ?? 'Tanpa matkul'}`;
      tone = 'warning';
      order = 2;
    } else {
      detail = `H-${diff} · ${task.course?.name ?? 'Tanpa matkul'}`;
      tone = 'info';
      order = 3;
    }
    reminders.push({
      id: `task-${task.id}`,
      icon,
      title: task.title,
      detail,
      tone,
      order,
    });
  }

  for (const item of dashboard?.todaySchedule ?? []) {
    reminders.push({
      id: `sched-${item.id}`,
      icon: CalendarClock,
      title: item.course.name,
      detail: `Hari ini ${item.startTime}–${item.endTime}${
        item.course.room ? ` · ${item.course.room}` : ''
      }`,
      tone: 'info',
      order: 4,
    });
  }

  for (const act of dashboard?.todayActivities ?? []) {
    reminders.push({
      id: `act-${act.id}`,
      icon: Dumbbell,
      title: act.name,
      detail: `Hari ini ${act.startTime}–${act.endTime}${
        act.location ? ` · ${act.location}` : ''
      }`,
      tone: 'info',
      order: 5,
    });
  }

  return reminders.sort((a, b) => a.order - b.order);
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(
    () => new Set(JSON.parse(localStorage.getItem(DISMISS_KEY) ?? '[]')),
  );
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.listTasks().catch(() => [] as LearningTask[]),
      api.getDashboard().catch(() => null),
    ]).then(([tasks, dashboard]) => {
      if (active) setReminders(buildReminders(tasks, dashboard));
    });
    return () => {
      active = false;
    };
  }, []);

  // Tutup dropdown saat klik di luar.
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const unseenCount = useMemo(
    () => reminders.filter((r) => !seen.has(r.id)).length,
    [reminders, seen],
  );

  const markAllSeen = () => {
    const ids = new Set(reminders.map((r) => r.id));
    setSeen(ids);
    localStorage.setItem(DISMISS_KEY, JSON.stringify([...ids]));
  };

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next && unseenCount > 0) markAllSeen();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={toggleOpen}
        title="Pengingat"
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        <Bell className="h-5 w-5" />
        {unseenCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unseenCount > 9 ? '9+' : unseenCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-[340px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <p className="flex items-center gap-2 text-sm font-extrabold text-slate-800 dark:text-slate-100">
              <AlarmClock className="h-4 w-4 text-brand-600" />
              Pengingat
            </p>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {reminders.length}
            </span>
          </div>

          <div className="max-h-[380px] overflow-y-auto">
            {reminders.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="mt-2 text-sm text-slate-400 dark:text-slate-500">
                  Tidak ada pengingat. Semua terkendali! 🎉
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {reminders.map((r) => (
                  <li key={r.id}>
                    <button
                      onClick={() => {
                        setOpen(false);
                        navigate('/learning');
                      }}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONE_CLS[r.tone]}`}
                      >
                        <r.icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                          {r.title}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {r.detail}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {reminders.length > 0 && (
            <button
              onClick={() => {
                setOpen(false);
                navigate('/learning');
              }}
              className="w-full border-t border-slate-100 py-2.5 text-center text-xs font-bold text-brand-600 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-brand-300 dark:hover:bg-slate-800/60"
            >
              Buka Learning Manager
            </button>
          )}
        </div>
      )}
    </div>
  );
}
