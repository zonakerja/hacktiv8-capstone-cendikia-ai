import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Dumbbell,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { api } from '../../api';
import ConfirmDialog from '../../components/ConfirmDialog';
import type { Activity, Course, CourseSchedule } from '../../types';
import {
  ACTIVITY_CATEGORY_META,
  btnGhost,
  btnPrimary,
  cardCls,
  COURSE_COLORS,
  DAY_NAMES,
  inputCls,
  selectCls,
} from './ui';

interface CourseForm {
  name: string;
  code: string;
  sks: number;
  lecturer: string;
  room: string;
  color: string;
  schedules: CourseSchedule[];
}

interface ActivityForm {
  name: string;
  category: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  location: string;
  color: string;
  notes: string;
}

const emptyCourseForm = (): CourseForm => ({
  name: '',
  code: '',
  sks: 2,
  lecturer: '',
  room: '',
  color: COURSE_COLORS[0],
  schedules: [
    { dayOfWeek: 1, startTime: '08:00', endTime: '09:40', type: 'kuliah' },
  ],
});

const emptyActivityForm = (): ActivityForm => ({
  name: '',
  category: 'organisasi',
  dayOfWeek: 1,
  startTime: '16:00',
  endTime: '17:30',
  location: '',
  color: '#f59e0b',
  notes: '',
});

export default function ScheduleTab({
  enrollmentId,
}: {
  enrollmentId?: string;
}) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [editing, setEditing] = useState<Course | 'new' | null>(null);
  const [editingActivity, setEditingActivity] = useState<
    Activity | 'new' | null
  >(null);
  const [form, setForm] = useState<CourseForm>(emptyCourseForm());
  const [activityForm, setActivityForm] = useState<ActivityForm>(
    emptyActivityForm(),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteCourse, setPendingDeleteCourse] =
    useState<Course | null>(null);
  const [pendingDeleteActivity, setPendingDeleteActivity] =
    useState<Activity | null>(null);

  const refresh = useCallback(() => {
    api.listCourses(enrollmentId).then(setCourses).catch(() => setCourses([]));
    api
      .listActivities(enrollmentId)
      .then(setActivities)
      .catch(() => setActivities([]));
  }, [enrollmentId]);

  useEffect(refresh, [refresh]);

  // ---------- Mata kuliah ----------

  const openNew = () => {
    setForm(emptyCourseForm());
    setEditing('new');
    setError(null);
  };

  const openEdit = (course: Course) => {
    setForm({
      name: course.name,
      code: course.code ?? '',
      sks: course.sks,
      lecturer: course.lecturer ?? '',
      room: course.room ?? '',
      color: course.color,
      schedules: course.schedules.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
        type: s.type,
      })),
    });
    setEditing(course);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      name: form.name,
      code: form.code || undefined,
      sks: form.sks,
      lecturer: form.lecturer || undefined,
      room: form.room || undefined,
      color: form.color,
      schedules: form.schedules,
      // Matkul baru otomatis masuk jenjang yang sedang dipilih.
      ...(editing === 'new' && enrollmentId ? { enrollmentId } : {}),
    };
    try {
      if (editing === 'new') {
        await api.createCourse(payload as Partial<Course>);
      } else if (editing) {
        await api.updateCourse(editing.id, payload as Partial<Course>);
      }
      setEditing(null);
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteCourse = async () => {
    if (!pendingDeleteCourse) return;
    await api.deleteCourse(pendingDeleteCourse.id);
    setPendingDeleteCourse(null);
    refresh();
  };

  const setScheduleField = (index: number, patch: Partial<CourseSchedule>) => {
    setForm((f) => ({
      ...f,
      schedules: f.schedules.map((s, i) =>
        i === index ? { ...s, ...patch } : s,
      ),
    }));
  };

  // ---------- Aktivitas non-akademik ----------

  const openNewActivity = () => {
    setActivityForm(emptyActivityForm());
    setEditingActivity('new');
    setError(null);
  };

  const openEditActivity = (activity: Activity) => {
    setActivityForm({
      name: activity.name,
      category: activity.category,
      dayOfWeek: activity.dayOfWeek,
      startTime: activity.startTime,
      endTime: activity.endTime,
      location: activity.location ?? '',
      color: activity.color,
      notes: activity.notes ?? '',
    });
    setEditingActivity(activity);
    setError(null);
  };

  const handleSubmitActivity = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      name: activityForm.name,
      category: activityForm.category,
      dayOfWeek: activityForm.dayOfWeek,
      startTime: activityForm.startTime,
      endTime: activityForm.endTime,
      location: activityForm.location || undefined,
      color: activityForm.color,
      notes: activityForm.notes || undefined,
      ...(editingActivity === 'new' && enrollmentId ? { enrollmentId } : {}),
    };
    try {
      if (editingActivity === 'new') {
        await api.createActivity(payload);
      } else if (editingActivity) {
        await api.updateActivity(editingActivity.id, payload);
      }
      setEditingActivity(null);
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteActivity = async () => {
    if (!pendingDeleteActivity) return;
    await api.deleteActivity(pendingDeleteActivity.id);
    setPendingDeleteActivity(null);
    refresh();
  };

  // Item jadwal mingguan gabungan (kuliah + aktivitas)
  const weeklyItems = (dayNo: number) =>
    [
      ...courses.flatMap((c) =>
        c.schedules
          .filter((s) => s.dayOfWeek === dayNo)
          .map((s) => ({
            kind: 'course' as const,
            name: c.name,
            color: c.color,
            startTime: s.startTime,
            endTime: s.endTime,
            badge:
              s.type === 'praktikum'
                ? { label: 'Praktikum', cls: 'bg-emerald-100 text-emerald-700' }
                : null,
          })),
      ),
      ...activities
        .filter((a) => a.dayOfWeek === dayNo)
        .map((a) => ({
          kind: 'activity' as const,
          name: a.name,
          color: a.color,
          startTime: a.startTime,
          endTime: a.endTime,
          badge:
            ACTIVITY_CATEGORY_META[a.category] ??
            ACTIVITY_CATEGORY_META.lainnya,
        })),
    ].sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="space-y-6">
      {/* Jadwal mingguan gabungan */}
      <section className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-extrabold text-slate-800 dark:text-slate-100">
            Jadwal Mingguan
          </h2>
          <div className="flex gap-2">
            <button onClick={openNewActivity} className={btnGhost}>
              <Dumbbell className="h-4 w-4 text-amber-500" />
              Aktivitas Non-Akademik
            </button>
            <button onClick={openNew} className={btnPrimary}>
              <Plus className="h-4 w-4" />
              Mata Kuliah
            </button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {DAY_NAMES.map((day, i) => {
            const items = weeklyItems(i + 1);
            return (
              <div
                key={day}
                className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-2.5"
              >
                <p className="pb-2 text-center text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {day}
                </p>
                <div className="space-y-1.5">
                  {items.length === 0 && (
                    <p className="py-2 text-center text-[11px] text-slate-300 dark:text-slate-600">
                      —
                    </p>
                  )}
                  {items.map((item, j) => (
                    <div
                      key={j}
                      className={`rounded-lg border-l-4 bg-white dark:bg-slate-900 p-2 shadow-sm ${
                        item.kind === 'activity'
                          ? 'border border-dashed border-slate-200 dark:border-slate-700'
                          : ''
                      }`}
                      style={{ borderLeftColor: item.color }}
                    >
                      <p className="truncate text-[11px] font-bold text-slate-800 dark:text-slate-100">
                        {item.name}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {item.startTime}–{item.endTime}
                      </p>
                      {item.badge && (
                        <span
                          className={`mt-0.5 inline-block rounded px-1.5 text-[9px] font-bold ${item.badge.cls}`}
                        >
                          {item.badge.label}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daftar mata kuliah */}
      <section>
        <h3 className="pb-3 text-sm font-extrabold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          Mata Kuliah
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.length === 0 && (
            <div className={`${cardCls} sm:col-span-2 lg:col-span-3`}>
              <p className="text-center text-sm text-slate-400 dark:text-slate-500">
                Belum ada mata kuliah. Klik{' '}
                <span className="font-bold text-brand-600">+ Mata Kuliah</span>{' '}
                untuk mulai menyusun jadwalmu.
              </p>
            </div>
          )}
          {courses.map((course) => (
            <div key={course.id} className={`${cardCls} group relative`}>
              <div className="flex items-start gap-3">
                <span
                  className="mt-1 h-9 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: course.color }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-slate-800 dark:text-slate-100">
                    {course.name}
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    {course.code && <span>{course.code} · </span>}
                    {course.sks} SKS
                    {course.enrollment && (
                      <span> · {course.enrollment.institution}</span>
                    )}
                  </p>
                </div>
                <div className="hidden shrink-0 gap-1 group-hover:flex">
                  <button
                    onClick={() => openEdit(course)}
                    className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setPendingDeleteCourse(course)}
                    className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                {course.lecturer && (
                  <p className="flex items-center gap-1.5">
                    <User className="h-3 w-3" /> {course.lecturer}
                  </p>
                )}
                {course.room && (
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3 w-3" /> {course.room}
                  </p>
                )}
                <p className="flex items-center gap-1.5">
                  <BookOpen className="h-3 w-3" />
                  {course.schedules.length > 0
                    ? course.schedules
                        .map(
                          (s) => `${DAY_NAMES[s.dayOfWeek - 1]} ${s.startTime}`,
                        )
                        .join(', ')
                    : 'Belum ada jadwal'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Daftar aktivitas non-akademik */}
      <section>
        <h3 className="pb-3 text-sm font-extrabold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          Aktivitas Non-Akademik
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activities.length === 0 && (
            <div className={`${cardCls} sm:col-span-2 lg:col-span-3`}>
              <p className="text-center text-sm text-slate-400 dark:text-slate-500">
                Belum ada aktivitas. Tambahkan organisasi, olahraga, kerja
                paruh waktu, les, dan kegiatan rutin lainnya.
              </p>
            </div>
          )}
          {activities.map((activity) => {
            const meta =
              ACTIVITY_CATEGORY_META[activity.category] ??
              ACTIVITY_CATEGORY_META.lainnya;
            return (
              <div key={activity.id} className={`${cardCls} group relative`}>
                <div className="flex items-start gap-3">
                  <span
                    className="mt-1 h-9 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: activity.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-slate-800 dark:text-slate-100">
                      {activity.name}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      {DAY_NAMES[activity.dayOfWeek - 1]},{' '}
                      {activity.startTime}–{activity.endTime}
                    </p>
                  </div>
                  <div className="hidden shrink-0 gap-1 group-hover:flex">
                    <button
                      onClick={() => openEditActivity(activity)}
                      className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setPendingDeleteActivity(activity)}
                      className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.cls}`}
                  >
                    {meta.label}
                  </span>
                  {activity.location && (
                    <span className="inline-flex items-center gap-0.5">
                      <MapPin className="h-3 w-3" />
                      {activity.location}
                    </span>
                  )}
                  {activity.notes && (
                    <span className="truncate text-slate-400 dark:text-slate-500">
                      · {activity.notes}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Modal form mata kuliah */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
                {editing === 'new' ? 'Mata Kuliah Baru' : 'Edit Mata Kuliah'}
              </h3>
              <button
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Nama Mata Kuliah *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={inputCls}
                    placeholder="cth: Algoritma & Pemrograman"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    SKS
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={form.sks}
                    onChange={(e) =>
                      setForm({ ...form, sks: Number(e.target.value) || 1 })
                    }
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Kode
                  </label>
                  <input
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    className={inputCls}
                    placeholder="cth: IF-2101"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Ruangan
                  </label>
                  <input
                    value={form.room}
                    onChange={(e) => setForm({ ...form, room: e.target.value })}
                    className={inputCls}
                    placeholder="cth: Lab 3"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                  Dosen / Guru
                </label>
                <input
                  value={form.lecturer}
                  onChange={(e) =>
                    setForm({ ...form, lecturer: e.target.value })
                  }
                  className={inputCls}
                  placeholder="cth: Dr. Budi Santoso"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-500 dark:text-slate-400">
                  Warna
                </label>
                <div className="flex gap-2">
                  {COURSE_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setForm({ ...form, color })}
                      className={`h-7 w-7 rounded-full transition-transform ${
                        form.color === color
                          ? 'scale-110 ring-2 ring-slate-800 ring-offset-2'
                          : 'hover:scale-110'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    Sesi Mingguan
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        schedules: [
                          ...f.schedules,
                          {
                            dayOfWeek: 1,
                            startTime: '08:00',
                            endTime: '09:40',
                            type: 'kuliah',
                          },
                        ],
                      }))
                    }
                    className="text-xs font-bold text-brand-600 hover:text-brand-700"
                  >
                    + Tambah sesi
                  </button>
                </div>
                <div className="space-y-2">
                  {form.schedules.map((schedule, i) => (
                    <div
                      key={i}
                      className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2"
                    >
                      <select
                        value={schedule.dayOfWeek}
                        onChange={(e) =>
                          setScheduleField(i, {
                            dayOfWeek: Number(e.target.value),
                          })
                        }
                        className={`${selectCls} !py-1.5 text-xs`}
                      >
                        {DAY_NAMES.map((d, j) => (
                          <option key={d} value={j + 1}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <input
                        type="time"
                        value={schedule.startTime}
                        onChange={(e) =>
                          setScheduleField(i, { startTime: e.target.value })
                        }
                        className={`${selectCls} !py-1.5 text-xs`}
                      />
                      <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                      <input
                        type="time"
                        value={schedule.endTime}
                        onChange={(e) =>
                          setScheduleField(i, { endTime: e.target.value })
                        }
                        className={`${selectCls} !py-1.5 text-xs`}
                      />
                      <select
                        value={schedule.type}
                        onChange={(e) =>
                          setScheduleField(i, { type: e.target.value })
                        }
                        className={`${selectCls} !py-1.5 text-xs`}
                      >
                        <option value="kuliah">Kuliah</option>
                        <option value="praktikum">Praktikum</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            schedules: f.schedules.filter((_, j) => j !== i),
                          }))
                        }
                        className="ml-auto rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className={btnGhost}
                >
                  Batal
                </button>
                <button type="submit" disabled={saving} className={btnPrimary}>
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal form aktivitas non-akademik */}
      {editingActivity && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setEditingActivity(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
                {editingActivity === 'new'
                  ? 'Aktivitas Non-Akademik Baru'
                  : 'Edit Aktivitas'}
              </h3>
              <button
                onClick={() => setEditingActivity(null)}
                className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitActivity} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Nama Aktivitas *
                  </label>
                  <input
                    required
                    value={activityForm.name}
                    onChange={(e) =>
                      setActivityForm({ ...activityForm, name: e.target.value })
                    }
                    className={inputCls}
                    placeholder="cth: Rapat BEM, Futsal"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Kategori
                  </label>
                  <select
                    value={activityForm.category}
                    onChange={(e) =>
                      setActivityForm({
                        ...activityForm,
                        category: e.target.value,
                      })
                    }
                    className={`${selectCls} w-full`}
                  >
                    {Object.entries(ACTIVITY_CATEGORY_META).map(
                      ([value, meta]) => (
                        <option key={value} value={value}>
                          {meta.label}
                        </option>
                      ),
                    )}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={activityForm.dayOfWeek}
                  onChange={(e) =>
                    setActivityForm({
                      ...activityForm,
                      dayOfWeek: Number(e.target.value),
                    })
                  }
                  className={selectCls}
                >
                  {DAY_NAMES.map((d, j) => (
                    <option key={d} value={j + 1}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={activityForm.startTime}
                  onChange={(e) =>
                    setActivityForm({
                      ...activityForm,
                      startTime: e.target.value,
                    })
                  }
                  className={selectCls}
                />
                <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                <input
                  type="time"
                  value={activityForm.endTime}
                  onChange={(e) =>
                    setActivityForm({
                      ...activityForm,
                      endTime: e.target.value,
                    })
                  }
                  className={selectCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Lokasi
                  </label>
                  <input
                    value={activityForm.location}
                    onChange={(e) =>
                      setActivityForm({
                        ...activityForm,
                        location: e.target.value,
                      })
                    }
                    className={inputCls}
                    placeholder="cth: GOR Kampus"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Catatan
                  </label>
                  <input
                    value={activityForm.notes}
                    onChange={(e) =>
                      setActivityForm({
                        ...activityForm,
                        notes: e.target.value,
                      })
                    }
                    className={inputCls}
                    placeholder="opsional"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-500 dark:text-slate-400">
                  Warna
                </label>
                <div className="flex gap-2">
                  {COURSE_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setActivityForm({ ...activityForm, color })}
                      className={`h-7 w-7 rounded-full transition-transform ${
                        activityForm.color === color
                          ? 'scale-110 ring-2 ring-slate-800 ring-offset-2'
                          : 'hover:scale-110'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingActivity(null)}
                  className={btnGhost}
                >
                  Batal
                </button>
                <button type="submit" disabled={saving} className={btnPrimary}>
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pendingDeleteCourse && (
        <ConfirmDialog
          title="Hapus mata kuliah?"
          description={
            <>
              <strong>{pendingDeleteCourse.name}</strong> beserta semua
              jadwal, kehadiran, dan komponen nilainya akan dihapus permanen.
            </>
          }
          onCancel={() => setPendingDeleteCourse(null)}
          onConfirm={confirmDeleteCourse}
        />
      )}

      {pendingDeleteActivity && (
        <ConfirmDialog
          title="Hapus aktivitas?"
          description={
            <>
              Aktivitas <strong>{pendingDeleteActivity.name}</strong> akan
              dihapus permanen.
            </>
          }
          onCancel={() => setPendingDeleteActivity(null)}
          onConfirm={confirmDeleteActivity}
        />
      )}
    </div>
  );
}
