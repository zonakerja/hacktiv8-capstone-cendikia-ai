import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookMarked,
  CalendarRange,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  ListTodo,
  TrendingUp,
  UserRound,
} from 'lucide-react';
import { api } from '../../api';
import type { Enrollment } from '../../types';
import NotificationBell from '../../components/NotificationBell';
import DashboardTab from './DashboardTab';
import ScheduleTab from './ScheduleTab';
import TasksTab from './TasksTab';
import AttendanceTab from './AttendanceTab';
import MaterialsTab from './MaterialsTab';
import GpaTab from './GpaTab';
import { LEVEL_LABELS } from './ui';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'schedule', label: 'Jadwal', icon: CalendarRange },
  { id: 'tasks', label: 'Tugas & Ujian', icon: ListTodo },
  { id: 'attendance', label: 'Kehadiran', icon: ClipboardCheck },
  { id: 'materials', label: 'Materi', icon: BookMarked },
  { id: 'gpa', label: 'IPK Tracker', icon: TrendingUp },
] as const;

type TabId = (typeof TABS)[number]['id'];

const ENROLLMENT_STORAGE_KEY = 'cendekia:active-enrollment';

export default function LearningPage() {
  const [tab, setTab] = useState<TabId>('dashboard');
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [enrollmentId, setEnrollmentId] = useState<string | undefined>(
    () => localStorage.getItem(ENROLLMENT_STORAGE_KEY) || undefined,
  );

  const refreshEnrollments = useCallback(async () => {
    try {
      const data = await api.getProfile();
      setEnrollments(data.enrollments);
      // Bersihkan pilihan yang sudah tidak ada.
      const stored = localStorage.getItem(ENROLLMENT_STORAGE_KEY);
      if (stored && !data.enrollments.some((e) => e.id === stored)) {
        localStorage.removeItem(ENROLLMENT_STORAGE_KEY);
        setEnrollmentId(undefined);
      }
    } catch {
      setEnrollments([]);
    }
  }, []);

  useEffect(() => {
    refreshEnrollments();
  }, [refreshEnrollments]);

  const changeEnrollment = (value: string) => {
    const next = value || undefined;
    setEnrollmentId(next);
    if (next) localStorage.setItem(ENROLLMENT_STORAGE_KEY, next);
    else localStorage.removeItem(ENROLLMENT_STORAGE_KEY);
  };

  const tabKey = enrollmentId ?? 'all';

  return (
    <div className="flex h-full flex-col bg-slate-100 dark:bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 pt-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 hover:text-brand-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Chat
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-cyan-400 shadow-md shadow-brand-500/30">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
                Learning Manager
              </h1>
              <p className="-mt-0.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                Kelola jadwal, tugas, materi, dan IPK-mu
              </p>
            </div>
          </div>

          {/* Selector jenjang (dikelola di halaman Profil) + notifikasi paling kanan */}
          <div className="ml-auto flex items-center gap-2">
            {enrollments.length > 0 ? (
              <>
                <label className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  Jenjang
                </label>
                <select
                  value={enrollmentId ?? ''}
                  onChange={(e) => changeEnrollment(e.target.value)}
                  className="max-w-[240px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none transition-colors focus:border-brand-400"
                >
                  <option value="">🌐 Semua Jenjang</option>
                  {enrollments.map((enr) => (
                    <option key={enr.id} value={enr.id}>
                      {LEVEL_LABELS[enr.level] ?? enr.level} — {enr.institution}
                      {enr.isCurrent ? ' ⭐' : ''}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 transition-colors hover:border-brand-400 hover:text-brand-700"
              >
                <UserRound className="h-3.5 w-3.5" />
                Atur Profil & Jenjang
              </Link>
            )}
            <NotificationBell />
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
                  ? 'border-brand-600 bg-brand-50/60 dark:bg-brand-500/10 text-brand-700 dark:text-brand-300'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-700'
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
          {tab === 'dashboard' && (
            <DashboardTab
              key={tabKey}
              enrollmentId={enrollmentId}
              onNavigate={setTab}
            />
          )}
          {tab === 'schedule' && (
            <ScheduleTab key={tabKey} enrollmentId={enrollmentId} />
          )}
          {tab === 'tasks' && (
            <TasksTab key={tabKey} enrollmentId={enrollmentId} />
          )}
          {tab === 'attendance' && (
            <AttendanceTab key={tabKey} enrollmentId={enrollmentId} />
          )}
          {tab === 'materials' && (
            <MaterialsTab key={tabKey} enrollmentId={enrollmentId} />
          )}
          {tab === 'gpa' && <GpaTab key={tabKey} enrollmentId={enrollmentId} />}
        </div>
      </div>
    </div>
  );
}

export type { TabId };
