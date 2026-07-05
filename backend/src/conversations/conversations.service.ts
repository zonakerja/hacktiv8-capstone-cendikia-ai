import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import {
  CreateConversationDto,
  UpdateConversationDto,
} from './dto/conversation.dto';

@Injectable()
export class ConversationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  findAll(userId: string, mode?: string) {
    return this.prisma.conversation.findMany({
      where: { userId, ...(mode ? { mode } : {}) },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        mode: true,
        languageStyle: true,
        eduLevel: true,
        updatedAt: true,
        _count: { select: { messages: true } },
      },
    });
  }

  async findOne(id: string, userId: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id, userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!conversation) {
      throw new NotFoundException('Percakapan tidak ditemukan');
    }
    return conversation;
  }

  create(userId: string, dto: CreateConversationDto) {
    return this.prisma.conversation.create({ data: { ...dto, userId } });
  }

  async update(id: string, userId: string, dto: UpdateConversationDto) {
    await this.ensureOwned(id, userId);
    return this.prisma.conversation.update({ where: { id }, data: dto });
  }

  async remove(id: string, userId: string) {
    await this.ensureOwned(id, userId);
    await this.prisma.conversation.delete({ where: { id } });
    await this.redis.del(`conv:${id}:history`);
    return { deleted: true };
  }

  private async ensureOwned(id: string, userId: string) {
    const found = await this.prisma.conversation.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException('Percakapan tidak ditemukan');
  }
}
