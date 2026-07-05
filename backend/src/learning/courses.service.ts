import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCourseDto,
  GradeComponentDto,
  UpdateCourseDto,
} from './dto/learning.dto';

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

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
