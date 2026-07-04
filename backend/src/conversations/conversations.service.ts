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

  findAll() {
    return this.prisma.conversation.findMany({
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        languageStyle: true,
        eduLevel: true,
        updatedAt: true,
        _count: { select: { messages: true } },
      },
    });
  }

  async findOne(id: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!conversation) {
      throw new NotFoundException('Percakapan tidak ditemukan');
    }
    return conversation;
  }

  create(dto: CreateConversationDto) {
    return this.prisma.conversation.create({ data: { ...dto } });
  }

  async update(id: string, dto: UpdateConversationDto) {
    await this.ensureExists(id);
    return this.prisma.conversation.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.ensureExists(id);
    await this.prisma.conversation.delete({ where: { id } });
    await this.redis.del(`conv:${id}:history`);
    return { deleted: true };
  }

  private async ensureExists(id: string) {
    const found = await this.prisma.conversation.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!found) throw new NotFoundException('Percakapan tidak ditemukan');
  }
}
