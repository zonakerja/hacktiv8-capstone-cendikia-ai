import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DEFAULT_USER, getAuth } from './auth';

/**
 * Membuat akun demo default saat aplikasi pertama kali dijalankan,
 * agar kredensial yang tertulis di halaman login selalu bisa dipakai.
 */
@Injectable()
export class AuthSeedService implements OnModuleInit {
  private readonly logger = new Logger(AuthSeedService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    try {
      const existing = await this.prisma.user.findUnique({
        where: { email: DEFAULT_USER.email },
        select: { id: true },
      });
      if (existing) return;

      await getAuth().api.signUpEmail({
        body: {
          name: DEFAULT_USER.name,
          email: DEFAULT_USER.email,
          password: DEFAULT_USER.password,
        },
      });
      this.logger.log(
        `Akun demo dibuat: ${DEFAULT_USER.email} / ${DEFAULT_USER.password}`,
      );
    } catch (error) {
      this.logger.error(
        `Gagal membuat akun demo: ${(error as Error).message}`,
      );
    }
  }
}
