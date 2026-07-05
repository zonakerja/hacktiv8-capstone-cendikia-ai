import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCourseDto,
  GradeComponentDto,
  UpdateCourseDto,
} from './dto/learning.dto';

const DAY_NAMES = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
];

export interface TimeSlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

/** Dua slot bentrok bila di hari sama dan rentang waktunya beririsan. */
export function slotsOverlap(a: TimeSlot, b: TimeSlot): boolean {
  return (
    a.dayOfWeek === b.dayOfWeek &&
    a.startTime < b.endTime &&
    b.startTime < a.endTime
  );
}

export function slotLabel(slot: TimeSlot): string {
  return `${DAY_NAMES[slot.dayOfWeek - 1]} ${slot.startTime}–${slot.endTime}`;
}

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Validasi jadwal tidak bentrok: antar sesi yang diajukan, dengan matkul
   * lain, dan dengan aktivitas non-akademik — dalam lingkup jenjang yang sama
   * (jadwal SMA lama tidak dianggap bentrok dengan jadwal kuliah sekarang).
   */
  async assertNoScheduleConflict(
    userId: string,
    enrollmentId: string | null,
    schedules: TimeSlot[],
    options: { excludeCourseId?: string; excludeActivityId?: string } = {},
  ) {
    // 1) Bentrok antar sesi yang diajukan sendiri.
    for (let i = 0; i < schedules.length; i++) {
      for (let j = i + 1; j < schedules.length; j++) {
        if (slotsOverlap(schedules[i], schedules[j])) {
          throw new BadRequestException(
            `Sesi ${slotLabel(schedules[i])} bentrok dengan sesi ${slotLabel(schedules[j])} dalam form yang sama`,
          );
        }
      }
    }
    if (schedules.length === 0) return;

    const scope = enrollmentId
      ? { OR: [{ enrollmentId }, { enrollmentId: null }] }
      : {};

    // 2) Bentrok dengan jadwal mata kuliah lain.
    const otherSchedules = await this.prisma.courseSchedule.findMany({
      where: {
        course: {
          userId,
          ...scope,
          ...(options.excludeCourseId
            ? { NOT: { id: options.excludeCourseId } }
            : {}),
        },
      },
      include: { course: { select: { name: true } } },
    });
    for (const slot of schedules) {
      const clash = otherSchedules.find((o) => slotsOverlap(slot, o));
      if (clash) {
        throw new BadRequestException(
          `Jadwal ${slotLabel(slot)} bentrok dengan mata kuliah "${clash.course.name}" (${slotLabel(clash)})`,
        );
      }
    }

    // 3) Bentrok dengan aktivitas non-akademik.
    const activities = await this.prisma.activity.findMany({
      where: {
        userId,
        ...scope,
        ...(options.excludeActivityId
          ? { NOT: { id: options.excludeActivityId } }
          : {}),
      },
    });
    for (const slot of schedules) {
      const clash = activities.find((a) => slotsOverlap(slot, a));
      if (clash) {
        throw new BadRequestException(
          `Jadwal ${slotLabel(slot)} bentrok dengan aktivitas "${clash.name}" (${slotLabel(clash)})`,
        );
      }
    }
  }

  findAll(userId: string, enrollmentId?: string) {
    return this.prisma.course.findMany({
      where: {
        userId,
        // Matkul tanpa jenjang tetap tampil di semua konteks.
        ...(enrollmentId
          ? { OR: [{ enrollmentId }, { enrollmentId: null }] }
          : {}),
      },
      orderBy: { createdAt: 'asc' },
      include: {
        schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
        components: { orderBy: { weight: 'desc' } },
        enrollment: { select: { id: true, institution: true, level: true } },
        _count: { select: { tasks: true, attendances: true, materials: true } },
      },
    });
  }

  async create(userId: string, dto: CreateCourseDto) {
    const { schedules, ...data } = dto;
    if (schedules?.length) {
      await this.assertNoScheduleConflict(
        userId,
        dto.enrollmentId ?? null,
        schedules,
      );
    }
    return this.prisma.course.create({
      data: {
        ...data,
        userId,
        schedules: schedules?.length
          ? { create: schedules.map((s) => ({ ...s })) }
          : undefined,
      },
      include: { schedules: true, components: true },
    });
  }

  async update(id: string, userId: string, dto: UpdateCourseDto) {
    await this.ensureOwned(id, userId);
    const { schedules, ...data } = dto;

    if (schedules) {
      const existing = await this.prisma.course.findUnique({
        where: { id },
        select: { enrollmentId: true },
      });
      await this.assertNoScheduleConflict(
        userId,
        dto.enrollmentId ?? existing?.enrollmentId ?? null,
        schedules,
        { excludeCourseId: id },
      );
    }

    return this.prisma.$transaction(async (tx) => {
      if (schedules) {
        await tx.courseSchedule.deleteMany({ where: { courseId: id } });
        if (schedules.length > 0) {
          await tx.courseSchedule.createMany({
            data: schedules.map((s) => ({ ...s, courseId: id })),
          });
        }
      }
      return tx.course.update({
        where: { id },
        data,
        include: { schedules: true, components: true },
      });
    });
  }

  async remove(id: string, userId: string) {
    await this.ensureOwned(id, userId);
    await this.prisma.course.delete({ where: { id } });
    return { deleted: true };
  }

  /** Ganti seluruh komponen penilaian sebuah mata kuliah sekaligus. */
  async setComponents(
    id: string,
    userId: string,
    components: GradeComponentDto[],
  ) {
    await this.ensureOwned(id, userId);
    return this.prisma.$transaction(async (tx) => {
      await tx.gradeComponent.deleteMany({ where: { courseId: id } });
      if (components.length > 0) {
        await tx.gradeComponent.createMany({
          data: components.map((c) => ({
            courseId: id,
            name: c.name,
            weight: c.weight,
            source: c.source,
            score: c.source === 'manual' ? c.score ?? null : null,
          })),
        });
      }
      return tx.gradeComponent.findMany({
        where: { courseId: id },
        orderBy: { weight: 'desc' },
      });
    });
  }

  async ensureOwned(id: string, userId: string) {
    const course = await this.prisma.course.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!course) throw new NotFoundException('Mata kuliah tidak ditemukan');
  }
}
