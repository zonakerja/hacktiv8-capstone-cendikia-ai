import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookMarked,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  ListTodo,
  TrendingUp,
} from 'lucide-react';
import DashboardTab from './DashboardTab';
import CalendarTab from './CalendarTab';
import ScheduleTab from './ScheduleTab';
import TasksTab from './TasksTab';
import AttendanceTab from './AttendanceTab';
import MaterialsTab from './MaterialsTab';
import GpaTab from './GpaTab';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'calendar', label: 'Kalender', icon: CalendarDays },
  { id: 'schedule', label: 'Jadwal', icon: CalendarRange },
  { id: 'tasks', label: 'Tugas & Ujian', icon: ListTodo },
  { id: 'attendance', label: 'Kehadiran', icon: ClipboardCheck },
  { id: 'materials', label: 'Materi', icon: BookMarked },
  { id: 'gpa', label: 'IPK Tracker', icon: TrendingUp },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function LearningPage() {
  const [tab, setTab] = useState<TabId>('dashboard');

  return (
    <div className="flex h-full flex-col bg-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 pt-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-brand-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Chat
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-fuchsia-500 shadow-md shadow-brand-500/30">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                Learning Manager
              </h1>
              <p className="-mt-0.5 text-[11px] font-medium text-slate-400">
                Kelola jadwal, tugas, materi, dan IPK-mu
              </p>
            </div>
          </div>
        </div>

        {/* Tab bar */}
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pt-3 sm:px-6">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-t-xl border-b-2 px-3.5 py-2.5 text-[13px] font-bold transition-colors ${
                tab === t.id
                  ? 'border-brand-600 bg-brand-50/60 text-brand-700'
                  : 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* Konten tab */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          {tab === 'dashboard' && <DashboardTab onNavigate={setTab} />}
          {tab === 'calendar' && <CalendarTab />}
          {tab === 'schedule' && <ScheduleTab />}
          {tab === 'tasks' && <TasksTab />}
          {tab === 'attendance' && <AttendanceTab />}
          {tab === 'materials' && <MaterialsTab />}
          {tab === 'gpa' && <GpaTab />}
        </div>
      </div>
    </div>
  );
}

export type { TabId };
