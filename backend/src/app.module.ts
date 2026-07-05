import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { GeminiModule } from './gemini/gemini.module';
import { SettingsModule } from './settings/settings.module';
import { ConversationsModule } from './conversations/conversations.module';
import { ChatModule } from './chat/chat.module';
import { DocumentsModule } from './documents/documents.module';
import { LearningModule } from './learning/learning.module';
import { ProfileModule } from './profile/profile.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule,
    PrismaModule,
    RedisModule,
    GeminiModule,
    SettingsModule,
    ConversationsModule,
    ChatModule,
    DocumentsModule,
    LearningModule,
    ProfileModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
