import { adaptArticles } from '@/utils/articleAdapter'
import { getArticles } from '@/lib/server-api'
import { absoluteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export default async function sitemap() {
  let articles = []
  try {
    articles = adaptArticles(await getArticles({ limit: 100 }, { revalidate: 300 }))
  } catch {
    // API not available at build time; sitemap will be populated at runtime
  }

  const staticRoutes = [
    {
      url: absoluteUrl('/'),
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 1,
    },
    {
      url: absoluteUrl('/about'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: absoluteUrl('/profile'),
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: absoluteUrl('/newsletters'),
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.7,
    },
  ]

  const articleRoutes = articles.map((article) => ({
    url: absoluteUrl(`/articles/${article.id}`),
    lastModified: article.updated_at || article.created_date || new Date(),
    changeFrequency: 'daily',
    priority: article.is_featured ? 0.9 : 0.8,
  }))

  return [...staticRoutes, ...articleRoutes]
}
