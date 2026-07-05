import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, AuthUser } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { CoursesService } from './courses.service';
import {
  CreateCourseDto,
  SetComponentsDto,
  UpdateCourseDto,
} from './dto/learning.dto';

@Controller('learning/courses')
@UseGuards(AuthGuard)
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Query('enrollmentId') enrollmentId?: string,
  ) {
    return this.courses.findAll(user.id, enrollmentId || undefined);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCourseDto) {
    return this.courses.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateCourseDto,
  ) {
    return this.courses.update(id, user.id, dto);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.courses.remove(id, user.id);
  }

  @Put(':id/components')
  setComponents(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: SetComponentsDto,
  ) {
    return this.courses.setComponents(id, user.id, dto.components);
  }
}
