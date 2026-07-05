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
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, AuthUser } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import {
  CreateEnrollmentDto,
  UpdateEnrollmentDto,
  UpdateProfileDto,
} from './dto/profile.dto';
import { ProfileService } from './profile.service';

@Controller('profile')
@UseGuards(AuthGuard)
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get()
  getFull(@CurrentUser() user: AuthUser) {
    return this.profile.getFull(user.id);
  }

  @Put()
  update(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.profile.updateProfile(user.id, dto);
  }

  @Post('enrollments')
  createEnrollment(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateEnrollmentDto,
  ) {
    return this.profile.createEnrollment(user.id, dto);
  }

  @Patch('enrollments/:id')
  updateEnrollment(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateEnrollmentDto,
  ) {
    return this.profile.updateEnrollment(id, user.id, dto);
  }

  @Delete('enrollments/:id')
  removeEnrollment(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.profile.removeEnrollment(id, user.id);
  }

  @Post('enrollments/:id/activate')
  activate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.profile.activate(id, user.id);
  }
}
