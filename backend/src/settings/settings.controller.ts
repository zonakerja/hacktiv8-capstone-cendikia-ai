import {
  Body,
  Controller,
  Delete,
  Get,
  Put,
  UseGuards,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { AuthGuard, AuthUser } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { SettingsService } from './settings.service';

class SetApiKeyDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'API key tidak valid (terlalu pendek)' })
  apiKey: string;
}

class GradeScaleItemDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(4)
  letter: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  min: number;

  @IsNumber()
  @Min(0)
  @Max(4)
  point: number;
}

class SetGradeScaleDto {
  @IsArray()
  @ArrayMinSize(2, { message: 'Skala nilai minimal 2 tingkat' })
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => GradeScaleItemDto)
  scale: GradeScaleItemDto[];
}

@Controller('settings')
@UseGuards(AuthGuard)
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get('api-key')
  status(@CurrentUser() user: AuthUser) {
    return this.settings.getApiKeyStatus(user.id);
  }

  @Put('api-key')
  set(@CurrentUser() user: AuthUser, @Body() dto: SetApiKeyDto) {
    return this.settings.setApiKey(user.id, dto.apiKey.trim());
  }

  @Delete('api-key')
  remove(@CurrentUser() user: AuthUser) {
    return this.settings.removeApiKey(user.id);
  }

  @Get('grade-scale')
  gradeScale(@CurrentUser() user: AuthUser) {
    return this.settings.getGradeScale(user.id);
  }

  @Put('grade-scale')
  setGradeScale(
    @CurrentUser() user: AuthUser,
    @Body() dto: SetGradeScaleDto,
  ) {
    return this.settings.setGradeScale(user.id, dto.scale);
  }

  @Delete('grade-scale')
  resetGradeScale(@CurrentUser() user: AuthUser) {
    return this.settings.resetGradeScale(user.id);
  }
}
