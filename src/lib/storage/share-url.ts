import { workloadFormSchema, type WorkloadFormValues } from '@/lib/schemas';

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    const byte = bytes[i];
    if (byte !== undefined) {
      binary += String.fromCharCode(byte);
    }
  }
  const base64 = typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  return base64.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function base64UrlToBytes(encoded: string): Uint8Array {
  const padded = encoded.replaceAll('-', '+').replaceAll('_', '/');
  const paddingLength = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(paddingLength);

  const binary =
    typeof atob === 'function' ? atob(base64) : Buffer.from(base64, 'base64').toString('binary');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes validated workload lines into a URL-safe string so reports can be
 * shared statelessly with zero database storage.
 */
export function encodeWorkloadsToParam(values: WorkloadFormValues): string {
  const json = JSON.stringify(values);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

/**
 * Decodes and strictly Zod-validates a stateless workload query parameter.
 * Returns `null` if missing, corrupted, or failing schema checks.
 */
export function decodeWorkloadsFromParam(
  encoded: string | null | undefined,
): WorkloadFormValues | null {
  if (!encoded || encoded.length > 16_000) {
    return null;
  }

  try {
    const bytes = base64UrlToBytes(encoded);
    const json = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(json);
    const result = workloadFormSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function buildStatelessReportUrl(origin: string, values: WorkloadFormValues): string {
  const encoded = encodeWorkloadsToParam(values);
  return `${origin}/calculate/results?d=${encodeURIComponent(encoded)}`;
}
