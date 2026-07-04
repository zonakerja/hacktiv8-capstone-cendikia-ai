import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Request } from 'express';
import { RedisService } from '../redis/redis.service';

const LIMIT = 20; // maksimal request chat
const WINDOW_SECONDS = 60; // per menit, per alamat IP

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(private readonly redis: RedisService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const ip = request.ip ?? 'unknown';
    const allowed = await this.redis.rateLimit(
      `ratelimit:chat:${ip}`,
      LIMIT,
      WINDOW_SECONDS,
    );
    if (!allowed) {
      throw new HttpException(
        'Terlalu banyak permintaan. Coba lagi sebentar ya 🙏',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}
