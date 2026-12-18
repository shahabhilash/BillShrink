import type { MetadataRoute } from 'next';

function getBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw && (raw.startsWith('https://') || raw.startsWith('http://'))) {
    return raw.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getBaseUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/calculate'],
        disallow: ['/api/', '/calculate/results'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
