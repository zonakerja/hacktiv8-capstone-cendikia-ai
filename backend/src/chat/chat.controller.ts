import {
  Body,
  Controller,
  HttpException,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard, AuthUser } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ChatService } from './chat.service';
import { ChatDto } from './dto/chat.dto';
import { RateLimitGuard } from './rate-limit.guard';

@Controller('chat')
@UseGuards(AuthGuard, RateLimitGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  /** Endpoint non-streaming (untuk testing / integrasi sederhana). */
  @Post()
  send(@CurrentUser() user: AuthUser, @Body() dto: ChatDto) {
    return this.chat.chat(
      dto.conversationId,
      dto.message,
      user.id,
      dto.attachments ?? [],
    );
  }

  /** Endpoint streaming SSE — dipakai oleh frontend. */
  @Post('stream')
  async stream(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChatDto,
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const write = (data: unknown) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    try {
      for await (const event of this.chat.chatStream(
        dto.conversationId,
        dto.message,
        user.id,
        dto.attachments ?? [],
      )) {
        write(event);
      }
    } catch (error) {
      const message =
        error instanceof HttpException
          ? error.message
          : 'Maaf, terjadi kesalahan saat menghubungi AI. Periksa API key Anda lalu coba lagi.';
      write({ type: 'error', text: message });
    } finally {
      res.end();
    }
  }
}
