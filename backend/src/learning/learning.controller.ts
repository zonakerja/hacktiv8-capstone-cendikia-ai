import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthUser } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { GpaService } from './gpa.service';

@Controller('learning')
@UseGuards(AuthGuard)
export class LearningController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gpa: GpaService,
  ) {}

  @Get('gpa')
  getGpa(@CurrentUser() user: AuthUser) {
    return this.gpa.compute(user.id);
  }

  /** Ringkasan untuk dashboard: jadwal hari ini, deadline terdekat, statistik. */
  @Get('dashboard')
  async dashboard(@CurrentUser() user: AuthUser) {
    const now = new Date();
    // JS: 0 = Minggu ... 6 = Sabtu → konversi ke 1 = Senin ... 7 = Minggu
    const today = now.getDay() === 0 ? 7 : now.getDay();

    const [todaySchedule, upcomingTasks, pendingCount, attendances, gpaData] =
      await Promise.all([
        this.prisma.courseSchedule.findMany({
          where: { dayOfWeek: today, course: { userId: user.id } },
          orderBy: { startTime: 'asc' },
          include: {
            course: {
              select: { id: true, name: true, color: true, room: true, lecturer: true },
            },
          },
        }),
        this.prisma.task.findMany({
          where: { userId: user.id, status: 'pending' },
          orderBy: { dueDate: 'asc' },
          take: 10,
          include: { course: { select: { id: true, name: true, color: true } } },
        }),
        this.prisma.task.count({
          where: { userId: user.id, status: 'pending' },
        }),
        this.prisma.attendance.findMany({
          where: { userId: user.id },
          select: { status: true },
        }),
        this.gpa.compute(user.id),
      ]);

    const overdueCount = upcomingTasks.filter(
      (t) => new Date(t.dueDate) < now,
    ).length;

    return {
      todaySchedule,
      upcomingTasks,
      stats: {
        pendingTasks: pendingCount,
        overdueTasks: overdueCount,
        attendanceRate: this.gpa.attendanceRate(
          attendances.map((a) => a.status),
        ),
        ipk: gpaData.ipk,
      },
    };
  }
}
