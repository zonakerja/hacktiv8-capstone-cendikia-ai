import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  /** API key Gemini milik user (null bila belum diatur). */
  async getGeminiKey(userId: string): Promise<string | null> {
    const setting = await this.prisma.userSetting.findUnique({
      where: { userId },
      select: { geminiApiKey: true },
    });
    return setting?.geminiApiKey ?? null;
  }

  async getApiKeyStatus(userId: string) {
    const key = await this.getGeminiKey(userId);
    return {
      hasKey: !!key,
      masked: key ? `••••••••${key.slice(-4)}` : null,
    };
  }

  async setApiKey(userId: string, apiKey: string) {
    await this.prisma.userSetting.upsert({
      where: { userId },
      create: { userId, geminiApiKey: apiKey },
      update: { geminiApiKey: apiKey },
    });
    return this.getApiKeyStatus(userId);
  }

  async removeApiKey(userId: string) {
    await this.prisma.userSetting.updateMany({
      where: { userId },
      data: { geminiApiKey: null },
    });
    return { hasKey: false, masked: null };
  }
}
