import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { PrismaClient } from '@prisma/client';

export const DEFAULT_USER = {
  name: 'Siswa Demo',
  email: 'demo@cendekia.ai',
  password: 'cendekia123',
};

// Klien Prisma khusus Better Auth (terpisah dari DI NestJS karena
// instance auth harus tersedia sebelum aplikasi Nest diinisialisasi).
function createAuth() {
  return betterAuth({
    database: prismaAdapter(new PrismaClient(), {
      provider: 'postgresql',
    }),
    secret:
      process.env.BETTER_AUTH_SECRET ?? 'cendekia-dev-secret-ganti-di-produksi',
    baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
    basePath: '/api/auth',
    trustedOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(
      ',',
    ),
    emailAndPassword: {
      enabled: true,
    },
  });
}

let authInstance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  if (!authInstance) {
    authInstance = createAuth();
  }
  return authInstance;
}
