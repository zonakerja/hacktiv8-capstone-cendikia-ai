import {
  Body,
  Controller,
  Delete,
  Get,
  Put,
  UseGuards,
} from '@nestjs/common';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { AuthGuard, AuthUser } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { SettingsService } from './settings.service';

class SetApiKeyDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'API key tidak valid (terlalu pendek)' })
  apiKey: string;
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
}
