import React from 'react'
import Link from 'next/link'
import { Globe } from 'lucide-react'
import TopicTag from '@/components/shared/TopicTag'
import ArticleVisual from '@/components/article/ArticleVisual'
import { getTopicColor, IMPORTANCE_COLORS, formatDate, REGION_LABELS } from '@/utils/topicColors'
import { getContentTypeShortLabel } from '@/utils/contentTypes'
function LargeArticleCard({ article, index }) {
  const { bg } = getTopicColor(article.topic)
  const importance = IMPORTANCE_COLORS[article.importance_level] || IMPORTANCE_COLORS.medium
  const contentTypeShort = getContentTypeShortLabel(article)

  return (
    <Link
      href={`/articles/${article.id}`}
      className="group relative border-b-2 border-editorial-text pb-6 mb-6 block"
    >
      <div
        className="absolute -left-4 top-0 text-[80px] font-black leading-none opacity-[0.06] select-none"
        style={{ color: bg }}
      >
        {String(index + 1).padStart(2, '0')}
      </div>

      <div className="relative">
        <ArticleVisual article={article} aspect="aspect-[16/7]" className="mb-5" />
        <div className="h-0.5 w-12 mb-3" style={{ backgroundColor: bg }} />

        <div className="flex flex-wrap items-center gap-2 mb-2">
          <TopicTag topic={article.topic} />
          {contentTypeShort && (
            <span className="text-[10px] font-bold text-white bg-[#E85D04] px-1.5 py-0.5 rounded">
              {contentTypeShort}
            </span>
          )}
          {article.source_region && REGION_LABELS[article.source_region] && (
            <span className="inline-flex items-center gap-0.5 text-[10px] text-[#1B3A5C] bg-blue-50 px-1.5 py-0.5 rounded font-medium">
              <Globe size={9} />
              {REGION_LABELS[article.source_region]}
            </span>
          )}
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: importance.dot }} title={importance.label} />
        </div>

        <h2 className="text-xl font-black text-editorial-text leading-tight mb-2 group-hover:text-[#1B3A5C] transition-colors">
          {article.title}
        </h2>

        <p className="text-editorial-muted text-sm leading-relaxed mb-3 line-clamp-2">
          {article.summary}
        </p>

        <div className="flex items-center gap-3 mt-3">
          {article.read_time_minutes && (
            <span className="text-xs text-editorial-muted">{article.read_time_minutes} 分鐘閱讀</span>
          )}
          {(article.recommendation_hint || article.recommendation_reason) && (
            <span className="text-xs text-[#E85D04] font-semibold">
              {article.recommendation_hint || article.recommendation_reason}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

function CompactArticleRow({ article }) {
  const { bg } = getTopicColor(article.topic)

  return (
    <Link
      href={`/articles/${article.id}`}
      className="group flex items-start gap-3 py-3 border-b border-editorial-border hover:border-editorial-text transition-colors"
    >
      <div className="shrink-0 w-1 h-full self-stretch" style={{ backgroundColor: bg }} />
      <div className="min-w-0">
        <div className="mb-1">
          <TopicTag topic={article.topic} />
        </div>
        <h3 className="text-sm font-bold text-editorial-text line-clamp-2 group-hover:text-[#1B3A5C] transition-colors">
          {article.title}
        </h3>
        <div className="text-xs text-editorial-muted mt-1">{formatDate(article.created_date)}</div>
      </div>
    </Link>
  )
}

export default function AsymmetricGrid({ leftArticles = [], rightArticles = [] }) {
  const hasRight = rightArticles.length > 0

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      {/* Section header */}
      <div className="flex items-center gap-4 mb-8">
        <h2 className="text-xs font-black tracking-wide uppercase text-editorial-muted">深度報導</h2>
        <div className="h-px flex-1 bg-editorial-border" />
      </div>

      <div className={`grid grid-cols-1 gap-8 ${hasRight ? 'lg:grid-cols-5' : ''}`}>
        {/* Left: large articles (full-width when no right col) */}
        <div className={hasRight ? 'lg:col-span-3 space-y-0' : 'space-y-0'}>
          {leftArticles.map((article, i) => (
            <LargeArticleCard key={article.id} article={article} index={i} />
          ))}
        </div>

        {/* Right: compact rows – only shown when there are articles */}
        {hasRight && (
          <div className="lg:col-span-2 lg:border-l-2 lg:border-editorial-text lg:pl-8">
            <div className="text-xs font-black tracking-wide uppercase text-editorial-muted mb-4">最新動態</div>
            {rightArticles.map((article) => (
              <CompactArticleRow key={article.id} article={article} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
