import { getSiteUrl } from '@/lib/seo'

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/articles/', '/about', '/newsletters', '/profile'],
        disallow: ['/admin/', '/api/'],
      },
    ],
    sitemap: `${getSiteUrl()}/sitemap.xml`,
    host: getSiteUrl(),
  }
}
