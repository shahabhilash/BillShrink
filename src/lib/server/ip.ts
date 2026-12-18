import 'server-only';

/**
 * Extracts a best-effort client IP address from standard proxy headers.
 * Uses the left-most entry of `x-forwarded-for`, falling back to `x-real-ip`
 * and `cf-connecting-ip`, or `'unknown'` when none are present.
 */
export function getClientIp(headers: Headers): string {
  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) {
    const first = forwardedFor.split(',')[0]?.trim();
    if (first && first.length > 0 && first.length <= 64) {
      return first;
    }
  }

  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp && realIp.length > 0 && realIp.length <= 64) {
    return realIp;
  }

  const cfIp = headers.get('cf-connecting-ip')?.trim();
  if (cfIp && cfIp.length > 0 && cfIp.length <= 64) {
    return cfIp;
  }

  return 'unknown';
}
