import 'server-only';

import { Resend } from 'resend';

import { getServerEnv } from './env';

let cachedResend: Resend | null = null;

export function getResendClient(): Resend {
  if (cachedResend) {
    return cachedResend;
  }

  const env = getServerEnv();
  cachedResend = new Resend(env.RESEND_API_KEY);
  return cachedResend;
}
