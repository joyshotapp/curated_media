import React from 'react'
import Link from 'next/link'
import { Globe } from 'lucide-react'
import TopicTag from '@/components/shared/TopicTag'
import ArticleVisual from '@/components/article/ArticleVisual'
import { getTopicColor, IMPORTANCE_COLORS, formatDate, REGION_LABELS } from '@/utils/topicColors'
import { getContentTypeShortLabel } from '@/utils/contentTypes'
function ArticleCard({ article, index }) {
  const { bg } = getTopicColor(article.topic)
  const importance = IMPORTANCE_COLORS[article.importance_level] || IMPORTANCE_COLORS.medium
  const contentTypeShort = getContentTypeShortLabel(article)

  return (
    <Link
      href={`/articles/${article.id}`}
      className="group relative flex flex-col border border-editorial-border hover:border-editorial-text transition-colors p-5"
    >
      <div
        className="absolute top-2 right-3 text-[64px] font-black leading-none opacity-[0.05] select-none"
        style={{ color: bg }}
      >
        {String(index + 1).padStart(2, '0')}
      </div>

      <div className="relative flex flex-col flex-1">
        <ArticleVisual article={article} aspect="aspect-[16/9]" className="mb-4 -mx-1" />
        <div className="h-0.5 w-8 mb-3" style={{ backgroundColor: bg }} />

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
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: importance.dot }}
            title={importance.label}
          />
        </div>

        <h3 className="font-black text-base text-editorial-text leading-snug mb-2 group-hover:text-[#1B3A5C] transition-colors line-clamp-3">
          {article.title}
        </h3>

        <p className="text-editorial-muted text-sm leading-relaxed flex-1 line-clamp-2 mb-3">
          {article.summary}
        </p>

        <div className="flex items-center justify-between mt-auto pt-3 border-t border-editorial-border">
          <span className="text-xs text-editorial-muted">
            {formatDate(article.created_date)}
            {article.read_time_minutes ? ` · ${article.read_time_minutes} 分鐘` : ''}
          </span>
          <span className="text-xs text-[#E85D04] font-bold group-hover:underline">閱讀全文 →</span>
        </div>
      </div>
    </Link>
  )
}

export default function ArticleGridSection({ articles = [], isLoading }) {
  if (isLoading) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="border border-editorial-border p-5 animate-pulse">
              <div className="h-3 w-16 bg-gray-200 mb-4" />
              <div className="h-5 bg-gray-200 mb-2" />
              <div className="h-5 w-3/4 bg-gray-200 mb-4" />
              <div className="h-3 bg-gray-100 mb-1" />
              <div className="h-3 w-2/3 bg-gray-100" />
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (!articles.length) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="text-editorial-muted">此主題目前沒有文章</div>
      </section>
    )
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex items-center gap-4 mb-8">
        <h2 className="text-xs font-black tracking-wide uppercase text-editorial-muted">更多報導</h2>
        <div className="h-px flex-1 bg-editorial-border" />
        <span className="text-xs text-editorial-muted">{articles.length} 篇</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {articles.map((article, i) => (
          <ArticleCard key={article.id} article={article} index={i} />
        ))}
      </div>
    </section>
  )
}
