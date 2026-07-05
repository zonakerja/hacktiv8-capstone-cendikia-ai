import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// ---------- Mata kuliah & jadwal ----------

export class ScheduleItemDto {
  @IsInt()
  @Min(1)
  @Max(7)
  dayOfWeek: number; // 1 = Senin ... 7 = Minggu

  @Matches(TIME_PATTERN, { message: 'startTime harus format HH:MM' })
  startTime: string;

  @Matches(TIME_PATTERN, { message: 'endTime harus format HH:MM' })
  endTime: string;

  @IsIn(['kuliah', 'praktikum'])
  type: string;
}

export class CreateCourseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  code?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(24)
  sks?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  lecturer?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  room?: string;

  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'color harus format hex #RRGGBB' })
  color?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScheduleItemDto)
  schedules?: ScheduleItemDto[];

  @IsOptional()
  @IsUUID()
  enrollmentId?: string;
}

export class UpdateCourseDto extends CreateCourseDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  declare name: string;
}

// ---------- Komponen penilaian ----------

export class GradeComponentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  name: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  weight: number;

  @IsIn(['manual', 'kehadiran', 'tugas', 'praktikum', 'ujian'])
  source: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  score?: number;
}

export class SetComponentsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GradeComponentDto)
  components: GradeComponentDto[];
}

// ---------- Tugas / praktikum / ujian ----------

export const TASK_TYPES = ['tugas', 'praktikum', 'kuis', 'proyek', 'ujian'];

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsIn(TASK_TYPES)
  type: string;

  @IsDateString()
  dueDate: string;

  @IsOptional()
  @IsUUID()
  courseId?: string;
}

export class UpdateTaskDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsIn(TASK_TYPES)
  type?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsIn(['pending', 'selesai'])
  status?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  score?: number;

  @IsOptional()
  @IsUUID()
  courseId?: string;
}

// ---------- Kehadiran ----------

export class UpsertAttendanceDto {
  @IsUUID()
  courseId: string;

  @IsDateString()
  date: string;

  @IsIn(['hadir', 'izin', 'sakit', 'alpa'])
  status: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}

// ---------- Aktivitas non-akademik ----------

export const ACTIVITY_CATEGORIES = [
  'organisasi',
  'olahraga',
  'kerja',
  'les',
  'ibadah',
  'komunitas',
  'lainnya',
];

export class CreateActivityDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @IsIn(ACTIVITY_CATEGORIES)
  category: string;

  @IsInt()
  @Min(1)
  @Max(7)
  dayOfWeek: number;

  @Matches(TIME_PATTERN, { message: 'startTime harus format HH:MM' })
  startTime: string;

  @Matches(TIME_PATTERN, { message: 'endTime harus format HH:MM' })
  endTime: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  location?: string;

  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'color harus format hex #RRGGBB' })
  color?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;

  @IsOptional()
  @IsUUID()
  enrollmentId?: string;
}

export class UpdateActivityDto extends CreateActivityDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  declare name: string;

  @IsOptional()
  @IsIn(ACTIVITY_CATEGORIES)
  declare category: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  declare dayOfWeek: number;

  @IsOptional()
  @Matches(TIME_PATTERN)
  declare startTime: string;

  @IsOptional()
  @Matches(TIME_PATTERN)
  declare endTime: string;
}

// ---------- Materi ----------

export class CreateMaterialDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title: string;

  @IsString()
  @IsNotEmpty()
  content: string;

  @IsOptional()
  @IsUUID()
  courseId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  category?: string;
}

export class UpdateMaterialDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsUUID()
  courseId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  category?: string;
}

export class EnrichMaterialDto {
  @IsIn(['ringkas', 'kuis', 'flashcard'])
  action: string;
}
