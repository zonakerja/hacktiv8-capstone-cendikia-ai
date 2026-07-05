import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { toNodeHandler } from 'better-auth/node';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';
import { getAuth } from './auth/auth';

async function bootstrap() {
  // bodyParser dimatikan agar Better Auth bisa membaca raw body
  // di endpoint /api/auth/* — parser JSON dipasang ulang setelahnya.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });

  const express = app.getHttpAdapter().getInstance();
  express.all('/api/auth/*', toNodeHandler(getAuth()));
  // Limit besar untuk lampiran multimodal chat (base64 gambar/PDF).
  app.use(json({ limit: '25mb' }));
  app.use(urlencoded({ extended: true }));

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? ['http://localhost:5173'],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true }),
  );

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port);
  console.log(`🎓 Cendekia AI backend berjalan di http://localhost:${port}/api`);
}
bootstrap();
