import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { api } from '../../api';
import type { Course, CourseSchedule } from '../../types';
import {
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

const emptyForm = (): CourseForm => ({
  name: '',
  code: '',
  sks: 2,
  lecturer: '',
  room: '',
  color: COURSE_COLORS[0],
  schedules: [{ dayOfWeek: 1, startTime: '08:00', endTime: '09:40', type: 'kuliah' }],
});

export default function ScheduleTab() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [editing, setEditing] = useState<Course | 'new' | null>(null);
  const [form, setForm] = useState<CourseForm>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    api.listCourses().then(setCourses).catch(() => setCourses([]));
  }, []);

  useEffect(refresh, [refresh]);

  const openNew = () => {
    setForm(emptyForm());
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

  const handleDelete = async (course: Course) => {
    if (
      !window.confirm(
        `Hapus mata kuliah "${course.name}"? Semua jadwal, kehadiran, dan komponen nilainya ikut terhapus.`,
      )
    )
      return;
    await api.deleteCourse(course.id);
    refresh();
  };

  const setScheduleField = (
    index: number,
    patch: Partial<CourseSchedule>,
  ) => {
    setForm((f) => ({
      ...f,
      schedules: f.schedules.map((s, i) =>
        i === index ? { ...s, ...patch } : s,
      ),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Jadwal mingguan */}
      <section className={cardCls}>
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-extrabold text-slate-800">
            Jadwal Mingguan
          </h2>
          <button onClick={openNew} className={btnPrimary}>
            <Plus className="h-4 w-4" />
            Mata Kuliah
          </button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {DAY_NAMES.map((day, i) => {
            const dayNo = i + 1;
            const items = courses
              .flatMap((c) =>
                c.schedules
                  .filter((s) => s.dayOfWeek === dayNo)
                  .map((s) => ({ course: c, schedule: s })),
              )
              .sort((a, b) =>
                a.schedule.startTime.localeCompare(b.schedule.startTime),
              );
            return (
              <div
                key={day}
                className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5"
              >
                <p className="pb-2 text-center text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  {day}
                </p>
                <div className="space-y-1.5">
                  {items.length === 0 && (
                    <p className="py-2 text-center text-[11px] text-slate-300">
                      —
                    </p>
                  )}
                  {items.map(({ course, schedule }, j) => (
                    <div
                      key={j}
                      className="rounded-lg border-l-4 bg-white p-2 shadow-sm"
                      style={{ borderLeftColor: course.color }}
                    >
                      <p className="truncate text-[11px] font-bold text-slate-800">
                        {course.name}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500">
                        {schedule.startTime}–{schedule.endTime}
                      </p>
                      {schedule.type === 'praktikum' && (
                        <span className="mt-0.5 inline-block rounded bg-emerald-100 px-1.5 text-[9px] font-bold text-emerald-700">
                          Praktikum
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
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses.length === 0 && (
          <div className={`${cardCls} sm:col-span-2 lg:col-span-3`}>
            <p className="text-center text-sm text-slate-400">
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
                <p className="truncate text-sm font-extrabold text-slate-800">
                  {course.name}
                </p>
                <p className="text-xs text-slate-400">
                  {course.code && <span>{course.code} · </span>}
                  {course.sks} SKS
                </p>
              </div>
              <div className="hidden shrink-0 gap-1 group-hover:flex">
                <button
                  onClick={() => openEdit(course)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(course)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="mt-3 space-y-1 text-xs text-slate-500">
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
                        (s) =>
                          `${DAY_NAMES[s.dayOfWeek - 1]} ${s.startTime}`,
                      )
                      .join(', ')
                  : 'Belum ada jadwal'}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Modal form mata kuliah */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editing === 'new' ? 'Mata Kuliah Baru' : 'Edit Mata Kuliah'}
              </h3>
              <button
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-500">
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
                  <label className="mb-1 block text-xs font-bold text-slate-500">
                    SKS
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8}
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
                  <label className="mb-1 block text-xs font-bold text-slate-500">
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
                  <label className="mb-1 block text-xs font-bold text-slate-500">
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
                <label className="mb-1 block text-xs font-bold text-slate-500">
                  Dosen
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
                <label className="mb-1.5 block text-xs font-bold text-slate-500">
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
                  <label className="text-xs font-bold text-slate-500">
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
                      className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2"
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
                      <span className="text-xs text-slate-400">—</span>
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
                        className="ml-auto rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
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
    </div>
  );
}
