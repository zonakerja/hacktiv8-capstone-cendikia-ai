import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  DEFAULT_GRADE_SCALE,
  GradeScaleItem,
  parseGradeScale,
} from '../learning/gpa.service';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Skala nilai IPK ----------

  async getGradeScale(userId: string) {
    const setting = await this.prisma.userSetting.findUnique({
      where: { userId },
      select: { gradeScale: true },
    });
    const isCustom =
      !!setting?.gradeScale && Array.isArray(setting.gradeScale);
    return {
      scale: parseGradeScale(setting?.gradeScale),
      isCustom,
      defaultScale: DEFAULT_GRADE_SCALE,
    };
  }

  async setGradeScale(userId: string, scale: GradeScaleItem[]) {
    const sorted = [...scale].sort((a, b) => b.min - a.min);
    await this.prisma.userSetting.upsert({
      where: { userId },
      create: {
        userId,
        gradeScale: sorted as unknown as Prisma.InputJsonValue,
      },
      update: { gradeScale: sorted as unknown as Prisma.InputJsonValue },
    });
    return this.getGradeScale(userId);
  }

  async resetGradeScale(userId: string) {
    await this.prisma.userSetting.updateMany({
      where: { userId },
      data: { gradeScale: Prisma.DbNull },
    });
    return this.getGradeScale(userId);
  }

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
