export const SITE_NAME = 'Curated Media'
export const SITE_TITLE = 'Curated Media | 面向決策者的精選媒體'
export const SITE_DESCRIPTION = 'Curated Media 聚焦科技、財經、政策與供應鏈，提供給決策者可快速吸收、可直接行動的精選深度報導與電子報。'

export function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
}

export function absoluteUrl(path = '/') {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${getSiteUrl()}${normalizedPath}`
}

export function trimText(value, maxLength = 160) {
  if (!value) return ''
  const clean = String(value).replace(/\s+/g, ' ').trim()
  if (clean.length <= maxLength) return clean
  return `${clean.slice(0, maxLength - 1).trim()}…`
}

export function buildArticleUrl(articleId) {
  return `/articles/${articleId}`
}

export function buildArticleMetadata(article) {
  const title = article?.title
    ? `${article.title} | ${SITE_NAME}`
    : SITE_TITLE
  const description = trimText(
    article?.deck || article?.summary || article?.subtitle || article?.content || SITE_DESCRIPTION,
    170,
  )
  const image = article?.hero_image_url || article?.image_url || article?.thumbnail_url
  const pathname = article?.id ? buildArticleUrl(article.id) : '/'

  return {
    title,
    description,
    alternates: {
      canonical: pathname,
    },
    openGraph: {
      title,
      description,
      url: absoluteUrl(pathname),
      siteName: SITE_NAME,
      type: 'article',
      locale: 'zh_TW',
      images: image
        ? [
            {
              url: image,
              alt: article?.image_caption || article?.title || SITE_NAME,
            },
          ]
        : undefined,
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      images: image ? [image] : undefined,
    },
  }
}

export function buildArticleJsonLd(article) {
  const image = article?.hero_image_url || article?.image_url || article?.thumbnail_url
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article?.title,
    description: trimText(article?.deck || article?.summary || article?.content, 220),
    image: image ? [image] : undefined,
    datePublished: article?.published_at || article?.created_date,
    dateModified: article?.updated_at || article?.published_at || article?.created_date,
    author: article?.author
      ? {
          '@type': 'Person',
          name: article.author,
        }
      : {
          '@type': 'Organization',
          name: SITE_NAME,
        },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: getSiteUrl(),
    },
    mainEntityOfPage: absoluteUrl(buildArticleUrl(article?.id)),
  }
}

export function buildWebsiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: getSiteUrl(),
    description: SITE_DESCRIPTION,
    inLanguage: 'zh-TW',
  }
}
