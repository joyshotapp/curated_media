import Navbar from '@/components/layout/Navbar'
import HeroSection from '@/components/home/HeroSection'
import AsymmetricGrid from '@/components/home/AsymmetricGrid'
import TopicFilterBar from '@/components/home/TopicFilterBar'
import ArticleGridSection from '@/components/home/ArticleGridSection'
import Footer from '@/components/shared/Footer'
import { getContentTypeLabel, getContentTypeOptions } from '@/utils/contentTypes'
import { adaptArticles } from '@/utils/articleAdapter'
import { articleMatchesCategory, articleMatchesContentType, articleMatchesRegion } from '@/utils/topicColors'
import { matchesHomeSearch, normalizeHomeFilters } from '@/utils/homeFilters'
import { getAdminSettings, getArticles } from '@/lib/server-api'
import { absoluteUrl, buildWebsiteJsonLd, SITE_DESCRIPTION, SITE_NAME, trimText } from '@/lib/seo'

export const revalidate = 300

export async function generateMetadata({ searchParams }) {
  const resolvedSearchParams = await searchParams
  const activeTopic = resolvedSearchParams?.topic || '全部'
  const activeRegion = resolvedSearchParams?.region || '全球'
  const activeType = resolvedSearchParams?.type || 'all'
  const searchQuery = resolvedSearchParams?.q || ''
  const settings = await getAdminSettings({ revalidate: 300 })
  const { topic: normalizedTopic, region: normalizedRegion, type: normalizedType } = normalizeHomeFilters({
    topic: activeTopic,
    region: activeRegion,
    type: activeType,
    settings
  })
  const contentTypes = getContentTypeOptions(settings)
  const activeTypeMeta = contentTypes.find((item) => item.id === normalizedType) || null

  const params = new URLSearchParams()
  if (normalizedTopic !== '全部') params.set('topic', normalizedTopic)
  if (normalizedRegion !== '全球') params.set('region', normalizedRegion)
  if (normalizedType !== 'all') params.set('type', normalizedType)
  if (searchQuery) params.set('q', searchQuery)
  const query = params.toString() ? `?${params.toString()}` : ''

  if (searchQuery) {
    const titleParts = [
      `搜尋「${searchQuery}」`,
      normalizedTopic !== '全部' ? normalizedTopic : null,
      normalizedRegion !== '全球' ? normalizedRegion : null,
      activeTypeMeta?.label || null
    ].filter(Boolean)
    const title = `${titleParts.join(' / ')} | ${SITE_NAME}`
    const scope = [normalizedTopic !== '全部' ? normalizedTopic : null, normalizedRegion !== '全球' ? normalizedRegion : null, activeTypeMeta?.label || null]
      .filter(Boolean)
      .join('、')
    const description = trimText(`搜尋 Curated Media 站內與「${searchQuery}」相關的精選報導與分析。${scope}`)
    return {
      title,
      description,
      robots: {
        index: false,
        follow: true,
      },
      alternates: {
        canonical: query ? `/${query}` : '/',
      },
    }
  }

  if (normalizedTopic !== '全部' || normalizedRegion !== '全球' || normalizedType !== 'all') {
    const titleParts = [normalizedTopic !== '全部' ? normalizedTopic : null, normalizedRegion !== '全球' ? normalizedRegion : null, activeTypeMeta?.label || null]
      .filter(Boolean)
    const title = `${titleParts.join(' / ')} 精選報導 | ${SITE_NAME}`
    const description = trimText(
      `Curated Media ${titleParts.join('、')} 篩選頁，聚焦決策者值得優先閱讀的深度報導與趨勢觀察。`
    )
    return {
      title,
      description,
      alternates: {
        canonical: query ? `/${query}` : '/',
      },
      openGraph: {
        title,
        description,
        url: absoluteUrl(query ? `/${query}` : '/'),
      },
      twitter: {
        title,
        description,
      },
    }
  }

  return {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    alternates: {
      canonical: '/',
    },
  }
}

export default async function HomePage({ searchParams }) {
  const resolvedSearchParams = await searchParams
  const rawTopic = resolvedSearchParams?.topic || '全部'
  const rawRegion = resolvedSearchParams?.region || '全球'
  const rawType = resolvedSearchParams?.type || 'all'
  const searchQuery = resolvedSearchParams?.q || ''
  const [articlesResponse, settings] = await Promise.all([
    getArticles({ limit: 50 }, { revalidate: 300 }),
    getAdminSettings({ revalidate: 300 })
  ])
  const articlesData = adaptArticles(articlesResponse)
  const { topic: activeTopic, region: activeRegion, type: activeType } = normalizeHomeFilters({
    topic: rawTopic,
    region: rawRegion,
    type: rawType,
    settings
  })
  const contentTypeOptions = getContentTypeOptions(settings)
  const activeTypeMeta = contentTypeOptions.find((item) => item.id === activeType) || null
  const contentTypeLabel = activeTypeMeta?.label || getContentTypeLabel(activeType)

  const filteredBase = articlesData
    .filter((article) => articleMatchesCategory(article, activeTopic))
    .filter((article) => articleMatchesRegion(article, activeRegion))
    .filter((article) => articleMatchesContentType(article, activeType))

  const hasActiveFilters = activeTopic !== '全部' || activeRegion !== '全球' || activeType !== 'all'
  const featuredPool = filteredBase.length ? filteredBase : (hasActiveFilters ? [] : articlesData)
  const featured = featuredPool.find((article) => article.is_featured) || featuredPool[0]
  const nonFeatured = featuredPool.filter((article) => article.id !== featured?.id)
  const leftArticles = nonFeatured.slice(0, 2)
  const rightArticles = nonFeatured.slice(2, 5)
  const filtered = filteredBase
  const displayed = searchQuery
    ? filtered.filter((article) => matchesHomeSearch(article, searchQuery))
    : filtered

  const websiteJsonLd = buildWebsiteJsonLd()

  return (
    <div className="min-h-screen bg-editorial-bg">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />

      <Navbar />

      {!searchQuery && featured && <HeroSection article={featured} />}

      {searchQuery && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-black tracking-wide uppercase text-editorial-muted">搜尋結果</span>
            <div className="h-px flex-1 bg-editorial-border" />
          </div>
          <h1 className="text-2xl font-black text-editorial-text">
            「{searchQuery}」共 {displayed.length} 篇
          </h1>
        </div>
      )}

      {!searchQuery && !hasActiveFilters && (
        <AsymmetricGrid leftArticles={leftArticles} rightArticles={rightArticles} />
      )}

      <TopicFilterBar
        activeTopic={activeTopic}
        activeRegion={activeRegion}
        activeType={activeType}
        activeQuery={searchQuery}
        settings={settings}
      />

      {!searchQuery && hasActiveFilters && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-black tracking-wide uppercase text-editorial-muted">篩選結果</span>
            <div className="h-px flex-1 bg-editorial-border" />
          </div>
          <h1 className="text-2xl font-black text-editorial-text">
            {[activeTopic !== '全部' ? activeTopic : null, activeRegion !== '全球' ? activeRegion : null, activeType !== 'all' ? contentTypeLabel : null]
              .filter(Boolean)
              .join(' / ') || '全部文章'}
          </h1>
        </div>
      )}

      <ArticleGridSection articles={displayed} isLoading={false} />

      <Footer />
    </div>
  )
}
