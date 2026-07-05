import { createAuthClient } from 'better-auth/react';

// Same-origin: request /api/auth/* diteruskan ke backend lewat proxy Vite.
export const authClient = createAuthClient();

export const DEMO_CREDENTIALS = {
  email: 'demo@cendekia.ai',
  password: 'cendekia123',
};

export const SKIP_KEY_FLAG = 'cendekia:skip-api-key';
