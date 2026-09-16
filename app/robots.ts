import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          //'/pricing',
          '/agreements/disclaimer',
          '/agreements/privacy-policy',
          '/agreements/terms-of-service',
          '/agreements/user-agreement',
        ],
        disallow: [
          '/dashboard',
          '/dashboard/',
          '/chat',
          '/sign-in',
          '/sign-up',
          '/forgetpassword',
          '/reset-password',
          '/api/',
        ],
      },
    ],
    sitemap: 'https://nithiai.lk/sitemap.xml',
  };
}
