import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CoursesService } from './courses.service';
import { CreateActivityDto, UpdateActivityDto } from './dto/learning.dto';

@Injectable()
export class ActivitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly courses: CoursesService,
  ) {}

  findAll(userId: string, enrollmentId?: string) {
    return this.prisma.activity.findMany({
      where: {
        userId,
        // Aktivitas tanpa jenjang selalu tampil di semua konteks.
        ...(enrollmentId
          ? { OR: [{ enrollmentId }, { enrollmentId: null }] }
          : {}),
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  }

  async create(userId: string, dto: CreateActivityDto) {
    await this.courses.assertNoScheduleConflict(
      userId,
      dto.enrollmentId ?? null,
      [
        {
          dayOfWeek: dto.dayOfWeek,
          startTime: dto.startTime,
          endTime: dto.endTime,
        },
      ],
    );
    return this.prisma.activity.create({ data: { ...dto, userId } });
  }

  async update(id: string, userId: string, dto: UpdateActivityDto) {
    await this.ensureOwned(id, userId);
    const existing = await this.prisma.activity.findUnique({ where: { id } });
    if (existing) {
      // Cek bentrok dengan nilai efektif (field lama + perubahan).
      await this.courses.assertNoScheduleConflict(
        userId,
        dto.enrollmentId ?? existing.enrollmentId ?? null,
        [
          {
            dayOfWeek: dto.dayOfWeek ?? existing.dayOfWeek,
            startTime: dto.startTime ?? existing.startTime,
            endTime: dto.endTime ?? existing.endTime,
          },
        ],
        { excludeActivityId: id },
      );
    }
    return this.prisma.activity.update({ where: { id }, data: dto });
  }

  async remove(id: string, userId: string) {
    await this.ensureOwned(id, userId);
    await this.prisma.activity.delete({ where: { id } });
    return { deleted: true };
  }

  private async ensureOwned(id: string, userId: string) {
    const found = await this.prisma.activity.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException('Aktivitas tidak ditemukan');
  }
}
