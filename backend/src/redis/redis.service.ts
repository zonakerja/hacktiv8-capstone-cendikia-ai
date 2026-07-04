import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * Wrapper Redis yang "graceful": jika Redis mati, aplikasi tetap berjalan
 * (cache & rate-limit dinonaktifkan sementara) — tidak melempar error ke user.
 */
@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;
  private available = false;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    this.client = new Redis(
      this.config.get<string>('REDIS_URL', 'redis://localhost:6379'),
      {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        retryStrategy: (times) => Math.min(times * 2000, 30000),
      },
    );
    this.client.on('ready', () => {
      this.available = true;
      this.logger.log('Terhubung ke Redis');
    });
    this.client.on('error', () => {
      if (this.available) this.logger.warn('Koneksi Redis terputus');
      this.available = false;
    });
    this.client.connect().catch(() => {
      this.logger.warn('Redis tidak tersedia — cache dinonaktifkan');
    });
  }

  async onModuleDestroy() {
    try {
      await this.client.quit();
    } catch {
      this.client.disconnect();
    }
  }

  get isAvailable(): boolean {
    return this.available;
  }

  async get(key: string): Promise<string | null> {
    if (!this.available) return null;
    try {
      return await this.client.get(key);
    } catch {
      return null;
    }
  }

  async setEx(key: string, value: string, ttlSeconds: number): Promise<void> {
    if (!this.available) return;
    try {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } catch {
      /* abaikan — cache best-effort */
    }
  }

  async del(...keys: string[]): Promise<void> {
    if (!this.available || keys.length === 0) return;
    try {
      await this.client.del(...keys);
    } catch {
      /* abaikan */
    }
  }

  /**
   * Rate limiter sederhana (fixed window). Return true bila request diizinkan.
   */
  async rateLimit(
    key: string,
    limit: number,
    windowSeconds: number,
  ): Promise<boolean> {
    if (!this.available) return true;
    try {
      const count = await this.client.incr(key);
      if (count === 1) await this.client.expire(key, windowSeconds);
      return count <= limit;
    } catch {
      return true;
    }
  }
}
