import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const EDUCATION_LEVELS = [
  'sd',
  'smp',
  'sma',
  'smk',
  'd3',
  'd4',
  's1',
  's2',
  's3',
  'lainnya',
];

export const ENROLLMENT_STATUSES = ['aktif', 'lulus', 'cuti', 'selesai'];

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @IsDateString()
  birthDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;
}

export class CreateEnrollmentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  institution: string;

  @IsIn(EDUCATION_LEVELS)
  level: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  major?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  studentNumber?: string;

  @IsOptional()
  @IsInt()
  @Min(1980)
  @Max(2100)
  startYear?: number;

  @IsOptional()
  @IsInt()
  @Min(1980)
  @Max(2100)
  endYear?: number;

  @IsOptional()
  @IsIn(ENROLLMENT_STATUSES)
  status?: string;

  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;
}

export class UpdateEnrollmentDto extends CreateEnrollmentDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  declare institution: string;

  @IsOptional()
  @IsIn(EDUCATION_LEVELS)
  declare level: string;
}
