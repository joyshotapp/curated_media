import React from 'react'
import Link from 'next/link'
import { Globe } from 'lucide-react'
import TopicTag from '@/components/shared/TopicTag'
import ArticleVisual from '@/components/article/ArticleVisual'
import { getContentTypeLabel } from '@/utils/contentTypes'
import { REGION_LABELS } from '@/utils/topicColors'
export default function HeroSection({ article }) {
  if (!article) return null
  const contentTypeLabel = getContentTypeLabel(article)

  return (
    <section className="relative bg-[#1B3A5C] min-h-[420px] sm:min-h-[520px] lg:min-h-[560px] flex items-center overflow-hidden">
      {/* Grid background */}
      <div className="grid-bg absolute inset-0 opacity-40" />

      {/* Large decorative number */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 text-[280px] font-black leading-none text-white opacity-[0.03] select-none pointer-events-none tracking-tighter">
        №
      </div>

      {/* Amber diagonal accent */}
      <div
        className="absolute right-0 top-0 bottom-0 w-64 hidden lg:block"
        style={{
          background: 'linear-gradient(135deg, transparent 0%, transparent 50%, #E85D04 50%)',
          opacity: 0.15,
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 items-center">
        <div className="max-w-3xl">
          {/* Issue label */}
          <div className="flex items-center gap-3 mb-6">
            <span className="text-xs text-blue-300 tracking-wide uppercase font-medium">
              今日精選
            </span>
            <span className="w-8 h-px bg-[#E85D04]" />
            <span className="text-xs text-blue-300 tracking-wide uppercase">
              {new Date().toLocaleDateString('zh-TW', { month: 'short', day: 'numeric' })}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <TopicTag topic={article.topic} size="lg" />
            {contentTypeLabel && (
              <span className="text-xs font-bold bg-[#E85D04] text-white px-2 py-0.5 rounded">
                {contentTypeLabel}
              </span>
            )}
            {article.source_region && REGION_LABELS[article.source_region] && (
              <span className="inline-flex items-center gap-1 text-xs text-blue-200 bg-white/10 px-2 py-0.5 rounded">
                <Globe size={10} />
                {REGION_LABELS[article.source_region]}
              </span>
            )}
          </div>

          {/* Headline */}
          <h1 className="text-white text-3xl sm:text-4xl lg:text-5xl font-black leading-tight mb-4 tracking-tight">
            {article.title}
          </h1>

          {/* Amber underline accent */}
          <div className="flex items-center gap-2 mb-5">
            <div className="h-1 w-16 bg-[#E85D04]" />
            <div className="h-px flex-1 bg-white/10 max-w-[200px]" />
          </div>

          {/* Teaser */}
          <p className="text-blue-100 text-lg leading-relaxed max-w-2xl mb-8 opacity-90">
            {article.deck || article.summary || article.content?.slice(0, 180) + '...'}
          </p>

          <div className="flex flex-wrap items-center gap-3 mb-8 text-xs text-blue-200">
            {article.author && <span>By {article.author}</span>}
            {article.read_time_minutes && <span>{article.read_time_minutes} 分鐘閱讀</span>}
            {article.source_name && <span>來源：{article.source_name}</span>}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-4">
            <Link
              href={`/articles/${article.id}`}
              className="bg-[#E85D04] text-white px-8 py-3 font-black tracking-editorial uppercase text-sm hover:bg-orange-500 transition-colors"
            >
              閱讀全文 →
            </Link>
            {(article.source_url || article.url) && (
              <a
                href={article.source_url || article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-200 text-sm hover:text-white transition-colors tracking-editorial uppercase border border-white/20 px-4 py-3 hover:border-white/40"
              >
                原始來源
              </a>
            )}
          </div>
        </div>
        <ArticleVisual
          article={article}
          aspect="aspect-[4/3]"
          showCaption
          className="hidden md:block shadow-2xl shadow-black/20"
        />
        </div>
      </div>

      {/* Bottom teaser bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-black/40 border-t border-white/10 hidden lg:block">
        <div className="max-w-7xl mx-auto px-6 py-2 flex items-center gap-3">
          <span className="text-xs text-[#E85D04] font-bold tracking-wide uppercase">Also In This Issue</span>
          <span className="w-4 h-px bg-[#E85D04]" />
          <span className="text-xs text-blue-300">全球 AI 情報 · 深度解析 · 台灣觀點</span>
        </div>
      </div>
    </section>
  )
}
