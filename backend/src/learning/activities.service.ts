import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateActivityDto, UpdateActivityDto } from './dto/learning.dto';

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaService) {}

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

  create(userId: string, dto: CreateActivityDto) {
    return this.prisma.activity.create({ data: { ...dto, userId } });
  }

  async update(id: string, userId: string, dto: UpdateActivityDto) {
    await this.ensureOwned(id, userId);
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
