import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, AuthUser } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AttendanceService } from './attendance.service';
import { UpsertAttendanceDto } from './dto/learning.dto';

@Controller('learning/attendance')
@UseGuards(AuthGuard)
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Query('courseId') courseId?: string,
  ) {
    return this.attendance.findAll(user.id, courseId || undefined);
  }

  @Post()
  upsert(@CurrentUser() user: AuthUser, @Body() dto: UpsertAttendanceDto) {
    return this.attendance.upsert(user.id, dto);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.attendance.remove(id, user.id);
  }
}
