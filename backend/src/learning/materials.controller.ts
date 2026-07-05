import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, AuthUser } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import {
  CreateMaterialDto,
  EnrichMaterialDto,
  UpdateMaterialDto,
} from './dto/learning.dto';
import { MaterialsService } from './materials.service';

@Controller('learning/materials')
@UseGuards(AuthGuard)
export class MaterialsController {
  constructor(private readonly materials: MaterialsService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.materials.findAll(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateMaterialDto) {
    return this.materials.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateMaterialDto,
  ) {
    return this.materials.update(id, user.id, dto);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.materials.remove(id, user.id);
  }

  @Post(':id/enrich')
  enrich(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: EnrichMaterialDto,
  ) {
    return this.materials.enrich(id, user.id, dto.action);
  }

  @Post(':id/to-knowledge')
  toKnowledge(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.materials.toKnowledge(id, user.id);
  }
}
