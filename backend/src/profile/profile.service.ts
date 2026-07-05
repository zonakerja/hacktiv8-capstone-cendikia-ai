import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateEnrollmentDto,
  UpdateEnrollmentDto,
  UpdateProfileDto,
} from './dto/profile.dto';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  /** Profil + seluruh jenjang pendidikan milik user. */
  async getFull(userId: string) {
    const [profile, enrollments] = await Promise.all([
      this.prisma.profile.findUnique({ where: { userId } }),
      this.prisma.enrollment.findMany({
        where: { userId },
        orderBy: [{ isCurrent: 'desc' }, { startYear: 'desc' }],
        include: { _count: { select: { courses: true, activities: true } } },
      }),
    ]);
    return { profile, enrollments };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const data = {
      ...dto,
      birthDate: dto.birthDate ? new Date(dto.birthDate) : undefined,
    };
    return this.prisma.profile.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  }

  async createEnrollment(userId: string, dto: CreateEnrollmentDto) {
    const count = await this.prisma.enrollment.count({ where: { userId } });
    const enrollment = await this.prisma.enrollment.create({
      // Jenjang pertama otomatis jadi konteks aktif.
      data: { ...dto, userId, isCurrent: dto.isCurrent ?? count === 0 },
    });
    if (enrollment.isCurrent) await this.makeCurrent(userId, enrollment.id);
    return enrollment;
  }

  async updateEnrollment(
    id: string,
    userId: string,
    dto: UpdateEnrollmentDto,
  ) {
    await this.ensureOwned(id, userId);
    const { isCurrent, ...data } = dto;
    const enrollment = await this.prisma.enrollment.update({
      where: { id },
      data,
    });
    if (isCurrent) await this.makeCurrent(userId, id);
    return this.prisma.enrollment.findUnique({ where: { id } });
  }

  async removeEnrollment(id: string, userId: string) {
    await this.ensureOwned(id, userId);
    await this.prisma.enrollment.delete({ where: { id } });
    return { deleted: true };
  }

  /** Tandai satu jenjang sebagai konteks aktif (yang lain dimatikan). */
  async activate(id: string, userId: string) {
    await this.ensureOwned(id, userId);
    await this.makeCurrent(userId, id);
    return this.prisma.enrollment.findUnique({ where: { id } });
  }

  private async makeCurrent(userId: string, id: string) {
    await this.prisma.$transaction([
      this.prisma.enrollment.updateMany({
        where: { userId, NOT: { id } },
        data: { isCurrent: false },
      }),
      this.prisma.enrollment.update({
        where: { id },
        data: { isCurrent: true },
      }),
    ]);
  }

  private async ensureOwned(id: string, userId: string) {
    const found = await this.prisma.enrollment.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException('Jenjang tidak ditemukan');
  }
}
