import {
  Body,
  Controller,
  HttpException,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';
import { ChatDto } from './dto/chat.dto';
import { RateLimitGuard } from './rate-limit.guard';

@Controller('chat')
@UseGuards(RateLimitGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  /** Endpoint non-streaming (untuk testing / integrasi sederhana). */
  @Post()
  send(@Body() dto: ChatDto) {
    return this.chat.chat(dto.conversationId, dto.message);
  }

  /** Endpoint streaming SSE — dipakai oleh frontend. */
  @Post('stream')
  async stream(@Body() dto: ChatDto, @Res() res: Response) {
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
      )) {
        write(event);
      }
    } catch (error) {
      const message =
        error instanceof HttpException
          ? error.message
          : 'Maaf, terjadi kesalahan saat menghubungi AI. Coba lagi ya.';
      write({ type: 'error', text: message });
    } finally {
      res.end();
    }
  }
}
