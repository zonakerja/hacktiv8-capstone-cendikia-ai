import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface GradeScaleItem {
  min: number;
  letter: string;
  point: number;
}

/**
 * Skala nilai default (umum di perguruan tinggi Indonesia).
 * User dapat mengganti rentangnya lewat pengaturan skala nilai.
 */
export const DEFAULT_GRADE_SCALE: GradeScaleItem[] = [
  { min: 85, letter: 'A', point: 4.0 },
  { min: 80, letter: 'AB', point: 3.5 },
  { min: 70, letter: 'B', point: 3.0 },
  { min: 65, letter: 'BC', point: 2.5 },
  { min: 55, letter: 'C', point: 2.0 },
  { min: 45, letter: 'D', point: 1.0 },
  { min: 0, letter: 'E', point: 0.0 },
];

/** Baca skala nilai kustom dari JSON dengan aman; fallback ke default. */
export function parseGradeScale(raw: unknown): GradeScaleItem[] {
  if (Array.isArray(raw)) {
    const items = raw.filter(
      (r): r is GradeScaleItem =>
        !!r &&
        typeof r.letter === 'string' &&
        r.letter.trim().length > 0 &&
        typeof r.min === 'number' &&
        typeof r.point === 'number',
    );
    if (items.length >= 2) {
      return [...items].sort((a, b) => b.min - a.min);
    }
  }
  return DEFAULT_GRADE_SCALE;
}

// Pemetaan sumber komponen otomatis → tipe tugas yang dirata-rata.
const SOURCE_TASK_TYPES: Record<string, string[]> = {
  tugas: ['tugas', 'kuis', 'proyek'],
  praktikum: ['praktikum'],
  ujian: ['ujian'],
};

export interface ComponentResult {
  id: string;
  name: string;
  weight: number;
  source: string;
  score: number | null; // nilai efektif (manual atau otomatis)
  auto: boolean;
}

export interface CourseGpaResult {
  id: string;
  name: string;
  code: string | null;
  sks: number;
  color: string;
  attendanceRate: number | null;
  components: ComponentResult[];
  totalWeight: number;
  finalScore: number | null;
  letter: string | null;
  point: number | null;
}

@Injectable()
export class GpaService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Hitung IPK: nilai akhir tiap matkul dari komponen penilaian
   * (komponen otomatis diambil dari kehadiran & rata-rata nilai
   * tugas/praktikum/ujian), lalu dibobot SKS. Skala nilai mengikuti
   * pengaturan user; bisa difilter per jenjang (enrollment).
   */
  async compute(userId: string, enrollmentId?: string) {
    const [courses, setting] = await Promise.all([
      this.prisma.course.findMany({
        where: {
          userId,
          ...(enrollmentId
            ? { OR: [{ enrollmentId }, { enrollmentId: null }] }
            : {}),
        },
        orderBy: { createdAt: 'asc' },
        include: {
          components: { orderBy: { weight: 'desc' } },
          tasks: {
            where: { score: { not: null } },
            select: { type: true, score: true },
          },
          attendances: { select: { status: true } },
        },
      }),
      this.prisma.userSetting.findUnique({
        where: { userId },
        select: { gradeScale: true },
      }),
    ]);
    const scale = parseGradeScale(setting?.gradeScale);

    const results: CourseGpaResult[] = courses.map((course) => {
      const attendanceRate = this.attendanceRate(
        course.attendances.map((a) => a.status),
      );

      const components: ComponentResult[] = course.components.map((comp) => {
        let score: number | null = null;
        if (comp.source === 'manual') {
          score = comp.score;
        } else if (comp.source === 'kehadiran') {
          score = attendanceRate;
        } else {
          const types = SOURCE_TASK_TYPES[comp.source] ?? [];
          const scores = course.tasks
            .filter((t) => types.includes(t.type))
            .map((t) => t.score as number);
          score = scores.length
            ? this.round(scores.reduce((a, b) => a + b, 0) / scores.length)
            : null;
        }
        return {
          id: comp.id,
          name: comp.name,
          weight: comp.weight,
          source: comp.source,
          score,
          auto: comp.source !== 'manual',
        };
      });

      // Nilai akhir = rata-rata tertimbang dari komponen yang sudah bernilai.
      const scored = components.filter((c) => c.score !== null);
      const weightSum = scored.reduce((a, c) => a + c.weight, 0);
      const finalScore =
        weightSum > 0
          ? this.round(
              scored.reduce((a, c) => a + (c.score as number) * c.weight, 0) /
                weightSum,
            )
          : null;
      const grade =
        finalScore !== null
          ? scale.find((g) => finalScore >= g.min) ??
            scale[scale.length - 1] ??
            null
          : null;

      return {
        id: course.id,
        name: course.name,
        code: course.code,
        sks: course.sks,
        color: course.color,
        attendanceRate,
        components,
        totalWeight: this.round(
          components.reduce((a, c) => a + c.weight, 0),
        ),
        finalScore,
        letter: grade?.letter ?? null,
        point: grade?.point ?? null,
      };
    });

    // IPK = Σ(bobot nilai × SKS) / Σ SKS — hanya matkul yang sudah bernilai.
    const graded = results.filter((r) => r.point !== null);
    const totalSks = graded.reduce((a, r) => a + r.sks, 0);
    const ipk =
      totalSks > 0
        ? this.round(
            graded.reduce((a, r) => a + (r.point as number) * r.sks, 0) /
              totalSks,
            2,
          )
        : null;

    return {
      ipk,
      totalSks: results.reduce((a, r) => a + r.sks, 0),
      gradedSks: totalSks,
      courses: results,
      scale,
    };
  }

  /** Persentase kehadiran: hanya status "hadir" yang dihitung hadir. */
  attendanceRate(statuses: string[]): number | null {
    if (statuses.length === 0) return null;
    const present = statuses.filter((s) => s === 'hadir').length;
    return this.round((present / statuses.length) * 100);
  }

  private round(value: number, decimals = 1): number {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
  }
}
