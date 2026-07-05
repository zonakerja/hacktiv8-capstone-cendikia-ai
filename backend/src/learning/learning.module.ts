import { Module } from '@nestjs/common';
import { DocumentsModule } from '../documents/documents.module';
import { ActivitiesController } from './activities.controller';
import { ActivitiesService } from './activities.service';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { GpaService } from './gpa.service';
import { LearningController } from './learning.controller';
import { MaterialsController } from './materials.controller';
import { MaterialsService } from './materials.service';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

@Module({
  imports: [DocumentsModule],
  controllers: [
    LearningController,
    CoursesController,
    TasksController,
    AttendanceController,
    MaterialsController,
    ActivitiesController,
  ],
  providers: [
    CoursesService,
    TasksService,
    AttendanceService,
    MaterialsService,
    ActivitiesService,
    GpaService,
  ],
  exports: [GpaService],
})
export class LearningModule {}
