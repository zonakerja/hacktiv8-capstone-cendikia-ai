import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  School,
  Star,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { api } from '../api';
import { authClient } from '../auth';
import ConfirmDialog from '../components/ConfirmDialog';
import type { Enrollment } from '../types';
import {
  btnGhost,
  btnPrimary,
  cardCls,
  ENROLLMENT_STATUS_LABELS,
  inputCls,
  LEVEL_LABELS,
  selectCls,
} from './learning/ui';

interface EnrollmentForm {
  institution: string;
  level: string;
  major: string;
  studentNumber: string;
  startYear: string;
  endYear: string;
  status: string;
}

const emptyEnrollmentForm = (): EnrollmentForm => ({
  institution: '',
  level: 's1',
  major: '',
  studentNumber: '',
  startYear: String(new Date().getFullYear()),
  endYear: '',
  status: 'aktif',
});

export default function ProfilePage() {
  const { data: session } = authClient.useSession();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    birthDate: '',
    bio: '',
  });
  const [editing, setEditing] = useState<Enrollment | 'new' | null>(null);
  const [form, setForm] = useState<EnrollmentForm>(emptyEnrollmentForm());
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Enrollment | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api.getProfile();
      setEnrollments(data.enrollments);
      setProfileForm({
        fullName: data.profile?.fullName ?? '',
        phone: data.profile?.phone ?? '',
        birthDate: data.profile?.birthDate
          ? data.profile.birthDate.slice(0, 10)
          : '',
        bio: data.profile?.bio ?? '',
      });
    } catch {
      /* abaikan */
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.updateProfile({
        fullName: profileForm.fullName || undefined,
        phone: profileForm.phone || undefined,
        birthDate: profileForm.birthDate || undefined,
        bio: profileForm.bio || undefined,
      });
      setNotice('Data diri tersimpan ✓');
      window.setTimeout(() => setNotice(null), 4000);
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openNewEnrollment = () => {
    setForm(emptyEnrollmentForm());
    setEditing('new');
    setError(null);
  };

  const openEditEnrollment = (enr: Enrollment) => {
    setForm({
      institution: enr.institution,
      level: enr.level,
      major: enr.major ?? '',
      studentNumber: enr.studentNumber ?? '',
      startYear: enr.startYear ? String(enr.startYear) : '',
      endYear: enr.endYear ? String(enr.endYear) : '',
      status: enr.status,
    });
    setEditing(enr);
    setError(null);
  };

  const saveEnrollment = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      institution: form.institution,
      level: form.level,
      major: form.major || undefined,
      studentNumber: form.studentNumber || undefined,
      startYear: form.startYear ? Number(form.startYear) : undefined,
      endYear: form.endYear ? Number(form.endYear) : undefined,
      status: form.status,
    };
    try {
      if (editing === 'new') {
        await api.createEnrollment(payload as Partial<Enrollment>);
      } else if (editing) {
        await api.updateEnrollment(editing.id, payload as Partial<Enrollment>);
      }
      setEditing(null);
      await refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteEnrollment = async () => {
    if (!pendingDelete) return;
    await api.deleteEnrollment(pendingDelete.id);
    setPendingDelete(null);
    await refresh();
  };

  const activate = async (enr: Enrollment) => {
    await api.activateEnrollment(enr.id);
    await refresh();
  };

  return (
    <div className="flex h-full flex-col bg-slate-100 dark:bg-slate-950">
      {/* Header halaman */}
      <header className="border-b border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 hover:text-brand-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Chat
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-cyan-400 shadow-md shadow-brand-500/30">
              <UserRound className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
                Profil Saya
              </h1>
              <p className="-mt-0.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                Data diri & jenjang pendidikanmu
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-5">
      {/* Data diri */}
      <section className={`${cardCls} lg:col-span-2`}>
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-cyan-400 text-xl font-extrabold text-white shadow-md shadow-brand-500/30">
            {(profileForm.fullName || session?.user.name || 'S')
              .charAt(0)
              .toUpperCase()}
          </div>
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-slate-800 dark:text-slate-100">
              <UserRound className="h-4 w-4 text-brand-600" />
              Data Diri
            </h2>
            <p className="text-xs text-slate-400 dark:text-slate-500">{session?.user.email}</p>
          </div>
        </div>

        <form onSubmit={saveProfile} className="mt-5 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
              Nama Lengkap
            </label>
            <input
              value={profileForm.fullName}
              onChange={(e) =>
                setProfileForm({ ...profileForm, fullName: e.target.value })
              }
              className={inputCls}
              placeholder="Nama lengkap sesuai identitas"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                No. HP
              </label>
              <input
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, phone: e.target.value })
                }
                className={inputCls}
                placeholder="08xxxxxxxxxx"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                Tanggal Lahir
              </label>
              <input
                type="date"
                value={profileForm.birthDate}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, birthDate: e.target.value })
                }
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
              Tentang Saya
            </label>
            <textarea
              rows={3}
              value={profileForm.bio}
              onChange={(e) =>
                setProfileForm({ ...profileForm, bio: e.target.value })
              }
              className={`${inputCls} resize-none`}
              placeholder="Ceritakan sedikit tentang dirimu & target belajarmu..."
            />
          </div>
          {notice && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
              {notice}
            </p>
          )}
          <button type="submit" disabled={saving} className={`${btnPrimary} w-full`}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Simpan Data Diri
          </button>
        </form>
      </section>

      {/* Jenjang pendidikan */}
      <section className="space-y-4 lg:col-span-3">
        <div className={cardCls}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-slate-800 dark:text-slate-100">
                <GraduationCap className="h-4 w-4 text-brand-600" />
                Jenjang Pendidikan
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400 dark:text-slate-500">
                Tambahkan semua jenjang & kampusmu — dari SMA sampai kuliah,
                bahkan 2 kampus sekaligus. Jenjang berbintang ⭐ menjadi
                konteks aktif; gunakan selector di kanan atas untuk berpindah.
              </p>
            </div>
            <button onClick={openNewEnrollment} className={`${btnPrimary} shrink-0`}>
              <Plus className="h-4 w-4" />
              Jenjang
            </button>
          </div>
        </div>

        {enrollments.length === 0 && (
          <div className={cardCls}>
            <p className="text-center text-sm text-slate-400 dark:text-slate-500">
              Belum ada jenjang. Tambahkan sekolah/kampusmu untuk memisahkan
              jadwal, mata kuliah, dan IPK per jenjang.
            </p>
          </div>
        )}

        {enrollments.map((enr) => (
          <div key={enr.id} className={`${cardCls} group`}>
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                  enr.isCurrent
                    ? 'bg-gradient-to-br from-brand-500 to-cyan-400 text-white shadow-md shadow-brand-500/30'
                    : 'bg-slate-100 dark:bg-slate-950 text-slate-400 dark:text-slate-500'
                }`}
              >
                <School className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                    {enr.institution}
                  </p>
                  <span className="rounded-full bg-brand-100 dark:bg-brand-500/20 px-2 py-0.5 text-[10px] font-bold text-brand-700 dark:text-brand-300">
                    {LEVEL_LABELS[enr.level] ?? enr.level}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      enr.status === 'aktif'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 dark:bg-slate-950 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {ENROLLMENT_STATUS_LABELS[enr.status] ?? enr.status}
                  </span>
                  {enr.isCurrent && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                      <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                      Konteks Aktif
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {enr.major && <span>{enr.major} · </span>}
                  {enr.studentNumber && <span>NIM/NIS: {enr.studentNumber} · </span>}
                  {enr.startYear ?? '?'}–{enr.endYear ?? 'sekarang'}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                  {enr._count?.courses ?? 0} matkul ·{' '}
                  {enr._count?.activities ?? 0} aktivitas
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {!enr.isCurrent && (
                  <button
                    onClick={() => activate(enr)}
                    title="Jadikan konteks aktif"
                    className="rounded-lg p-2 text-slate-400 dark:text-slate-500 hover:bg-amber-50 hover:text-amber-500"
                  >
                    <BadgeCheck className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => openEditEnrollment(enr)}
                  className="rounded-lg p-2 text-slate-400 dark:text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setPendingDelete(enr)}
                  className="rounded-lg p-2 text-slate-400 dark:text-slate-500 hover:bg-slate-100 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Modal form jenjang */}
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
                {editing === 'new' ? 'Jenjang Baru' : 'Edit Jenjang'}
              </h3>
              <button
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-slate-400 dark:text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveEnrollment} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                  Nama Sekolah / Kampus *
                </label>
                <input
                  required
                  value={form.institution}
                  onChange={(e) =>
                    setForm({ ...form, institution: e.target.value })
                  }
                  className={inputCls}
                  placeholder="cth: Universitas Indonesia"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Jenjang
                  </label>
                  <select
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                    className={`${selectCls} w-full`}
                  >
                    {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                    className={`${selectCls} w-full`}
                  >
                    {Object.entries(ENROLLMENT_STATUS_LABELS).map(
                      ([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ),
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Jurusan / Prodi
                  </label>
                  <input
                    value={form.major}
                    onChange={(e) => setForm({ ...form, major: e.target.value })}
                    className={inputCls}
                    placeholder="cth: Teknik Informatika"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    NIS / NIM
                  </label>
                  <input
                    value={form.studentNumber}
                    onChange={(e) =>
                      setForm({ ...form, studentNumber: e.target.value })
                    }
                    className={inputCls}
                    placeholder="cth: 2206123456"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Tahun Masuk
                  </label>
                  <input
                    type="number"
                    min={1980}
                    max={2100}
                    value={form.startYear}
                    onChange={(e) =>
                      setForm({ ...form, startYear: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
                    Tahun Selesai (opsional)
                  </label>
                  <input
                    type="number"
                    min={1980}
                    max={2100}
                    value={form.endYear}
                    onChange={(e) =>
                      setForm({ ...form, endYear: e.target.value })
                    }
                    className={inputCls}
                    placeholder="kosongkan bila masih aktif"
                  />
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
        </div>
      </div>

      {pendingDelete && (
        <ConfirmDialog
          title="Hapus jenjang?"
          description={
            <>
              <strong>{pendingDelete.institution}</strong> akan dihapus. Mata
              kuliah di jenjang ini tidak ikut terhapus (menjadi tanpa
              jenjang).
            </>
          }
          onCancel={() => setPendingDelete(null)}
          onConfirm={confirmDeleteEnrollment}
        />
      )}
    </div>
  );
}
