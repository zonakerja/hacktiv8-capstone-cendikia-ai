import { useEffect, useState } from 'react';
import {
  AlarmClock,
  CalendarClock,
  ClipboardCheck,
  ListTodo,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import { api } from '../../api';
import type { DashboardData } from '../../types';
import type { TabId } from './LearningPage';
import { cardCls, deadlineBadge, fmtDateTime, TASK_TYPE_META } from './ui';

export default function DashboardTab({
  onNavigate,
}: {
  onNavigate: (tab: TabId) => void;
}) {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    api.getDashboard().then(setData).catch(() => setData(null));
  }, []);

  if (!data) {
    return <p className="py-10 text-center text-sm text-slate-400">Memuat dashboard...</p>;
  }

  const { stats, todaySchedule, upcomingTasks } = data;

  const statCards = [
    {
      label: 'IPK Saat Ini',
      value: stats.ipk !== null ? stats.ipk.toFixed(2) : '—',
      sub: stats.ipk !== null ? 'dari skala 4.00' : 'belum ada nilai',
      icon: TrendingUp,
      accent: 'from-brand-500 to-violet-600',
      tab: 'gpa' as TabId,
    },
    {
      label: 'Tugas Pending',
      value: String(stats.pendingTasks),
      sub:
        stats.overdueTasks > 0
          ? `${stats.overdueTasks} terlambat ⚠️`
          : 'semua terkendali',
      icon: ListTodo,
      accent: 'from-sky-500 to-blue-600',
      tab: 'tasks' as TabId,
    },
    {
      label: 'Kehadiran',
      value:
        stats.attendanceRate !== null ? `${stats.attendanceRate}%` : '—',
      sub: stats.attendanceRate !== null ? 'tingkat hadir' : 'belum tercatat',
      icon: ClipboardCheck,
      accent: 'from-emerald-500 to-teal-600',
      tab: 'attendance' as TabId,
    },
    {
      label: 'Kelas Hari Ini',
      value: String(todaySchedule.length),
      sub: todaySchedule.length > 0 ? 'sesi terjadwal' : 'tidak ada kelas 🎉',
      icon: CalendarClock,
      accent: 'from-amber-500 to-orange-600',
      tab: 'schedule' as TabId,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Kartu statistik */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((card) => (
          <button
            key={card.label}
            onClick={() => onNavigate(card.tab)}
            className={`${cardCls} group text-left transition-all hover:-translate-y-0.5 hover:shadow-md`}
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} shadow-md`}
            >
              <card.icon className="h-5 w-5 text-white" />
            </div>
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
              {card.value}
            </p>
            <p className="text-[13px] font-bold text-slate-600">{card.label}</p>
            <p className="text-xs text-slate-400">{card.sub}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Jadwal hari ini */}
        <section className={cardCls}>
          <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-slate-800">
            <CalendarClock className="h-4 w-4 text-brand-600" />
            Jadwal Hari Ini
          </h2>
          {todaySchedule.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">
              Tidak ada kelas hari ini. Waktu yang pas untuk mencicil tugas! 💪
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {todaySchedule.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3"
                >
                  <span
                    className="h-10 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.course.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-800">
                      {item.course.name}
                    </p>
                    <p className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold">
                        {item.startTime}–{item.endTime}
                      </span>
                      {item.course.room && (
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="h-3 w-3" />
                          {item.course.room}
                        </span>
                      )}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      item.type === 'praktikum'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-brand-100 text-brand-700'
                    }`}
                  >
                    {item.type === 'praktikum' ? 'Praktikum' : 'Kuliah'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Deadline terdekat (pengingat) */}
        <section className={cardCls}>
          <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-slate-800">
            <AlarmClock className="h-4 w-4 text-rose-500" />
            Pengingat Deadline
          </h2>
          {upcomingTasks.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">
              Tidak ada deadline menunggu. Nikmati harimu! ☀️
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {upcomingTasks.map((task) => {
                const badge = deadlineBadge(task.dueDate);
                const typeMeta = TASK_TYPE_META[task.type] ?? TASK_TYPE_META.tugas;
                return (
                  <li
                    key={task.id}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-800">
                        {task.title}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${typeMeta.cls}`}
                        >
                          {typeMeta.label}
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
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
