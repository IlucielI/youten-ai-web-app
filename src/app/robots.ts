import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://youten.bayuanugerah.my.id';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/login', '/register', '/forgot-password', '/privacy', '/terms'],
        disallow: [
          '/dashboard',
          '/dashboard/*',
          '/recordings',
          '/recordings/*',
          '/settings',
          '/settings/*',
          '/api/*',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
