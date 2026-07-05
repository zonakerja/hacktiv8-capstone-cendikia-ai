import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CoursesService } from './courses.service';
import { UpsertAttendanceDto } from './dto/learning.dto';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly courses: CoursesService,
  ) {}

  findAll(userId: string, courseId?: string) {
    return this.prisma.attendance.findMany({
      where: { userId, ...(courseId ? { courseId } : {}) },
      orderBy: { date: 'desc' },
      include: { course: { select: { id: true, name: true, color: true } } },
    });
  }

  /** Satu catatan kehadiran per matkul per tanggal (upsert). */
  async upsert(userId: string, dto: UpsertAttendanceDto) {
    await this.courses.ensureOwned(dto.courseId, userId);
    const date = new Date(dto.date);
    return this.prisma.attendance.upsert({
      where: {
        courseId_date: { courseId: dto.courseId, date },
      },
      create: {
        userId,
        courseId: dto.courseId,
        date,
        status: dto.status,
        note: dto.note,
      },
      update: { status: dto.status, note: dto.note },
      include: { course: { select: { id: true, name: true, color: true } } },
    });
  }

  async remove(id: string, userId: string) {
    const record = await this.prisma.attendance.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!record) throw new NotFoundException('Catatan kehadiran tidak ditemukan');
    await this.prisma.attendance.delete({ where: { id } });
    return { deleted: true };
  }
}
