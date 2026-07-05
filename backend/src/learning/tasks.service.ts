import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CoursesService } from './courses.service';
import { CreateTaskDto, UpdateTaskDto } from './dto/learning.dto';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly courses: CoursesService,
  ) {}

  findAll(userId: string) {
    return this.prisma.task.findMany({
      where: { userId },
      orderBy: { dueDate: 'asc' },
      include: {
        course: { select: { id: true, name: true, color: true } },
      },
    });
  }

  async create(userId: string, dto: CreateTaskDto) {
    if (dto.courseId) await this.courses.ensureOwned(dto.courseId, userId);
    return this.prisma.task.create({
      data: { ...dto, dueDate: new Date(dto.dueDate), userId },
      include: { course: { select: { id: true, name: true, color: true } } },
    });
  }

  async update(id: string, userId: string, dto: UpdateTaskDto) {
    await this.ensureOwned(id, userId);
    if (dto.courseId) await this.courses.ensureOwned(dto.courseId, userId);
    return this.prisma.task.update({
      where: { id },
      data: {
        ...dto,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      },
      include: { course: { select: { id: true, name: true, color: true } } },
    });
  }

  async remove(id: string, userId: string) {
    await this.ensureOwned(id, userId);
    await this.prisma.task.delete({ where: { id } });
    return { deleted: true };
  }

  private async ensureOwned(id: string, userId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!task) throw new NotFoundException('Tugas tidak ditemukan');
  }
}
