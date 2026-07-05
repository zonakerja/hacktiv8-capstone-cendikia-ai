import { Controller, Get, Query, UseGuards } from '@nestjs/common';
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
  getGpa(
    @CurrentUser() user: AuthUser,
    @Query('enrollmentId') enrollmentId?: string,
  ) {
    return this.gpa.compute(user.id, enrollmentId || undefined);
  }

  /** Ringkasan untuk dashboard: jadwal & aktivitas hari ini, deadline, statistik. */
  @Get('dashboard')
  async dashboard(
    @CurrentUser() user: AuthUser,
    @Query('enrollmentId') enrollmentIdRaw?: string,
  ) {
    const enrollmentId = enrollmentIdRaw || undefined;
    const now = new Date();
    // JS: 0 = Minggu ... 6 = Sabtu → konversi ke 1 = Senin ... 7 = Minggu
    const today = now.getDay() === 0 ? 7 : now.getDay();

    // Data tanpa jenjang selalu ikut tampil di semua konteks.
    const enrollmentFilter = enrollmentId
      ? { OR: [{ enrollmentId }, { enrollmentId: null }] }
      : {};
    const taskFilter = enrollmentId
      ? {
          OR: [
            { courseId: null },
            { course: { OR: [{ enrollmentId }, { enrollmentId: null }] } },
          ],
        }
      : {};

    const [
      todaySchedule,
      todayActivities,
      upcomingTasks,
      pendingCount,
      attendances,
      gpaData,
    ] = await Promise.all([
      this.prisma.courseSchedule.findMany({
        where: {
          dayOfWeek: today,
          course: { userId: user.id, ...enrollmentFilter },
        },
        orderBy: { startTime: 'asc' },
        include: {
          course: {
            select: {
              id: true,
              name: true,
              color: true,
              room: true,
              lecturer: true,
            },
          },
        },
      }),
      this.prisma.activity.findMany({
        where: { userId: user.id, dayOfWeek: today, ...enrollmentFilter },
        orderBy: { startTime: 'asc' },
      }),
      this.prisma.task.findMany({
        where: { userId: user.id, status: 'pending', ...taskFilter },
        orderBy: { dueDate: 'asc' },
        take: 10,
        include: { course: { select: { id: true, name: true, color: true } } },
      }),
      this.prisma.task.count({
        where: { userId: user.id, status: 'pending', ...taskFilter },
      }),
      this.prisma.attendance.findMany({
        where: { userId: user.id },
        select: { status: true },
      }),
      this.gpa.compute(user.id, enrollmentId),
    ]);

    const overdueCount = upcomingTasks.filter(
      (t) => new Date(t.dueDate) < now,
    ).length;

    return {
      todaySchedule,
      todayActivities,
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
