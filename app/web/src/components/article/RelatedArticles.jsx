import React from 'react'
import Link from 'next/link'
import TopicTag from '@/components/shared/TopicTag'
import ArticleVisual from '@/components/article/ArticleVisual'
import { getTopicColor } from '@/utils/topicColors'

export default function RelatedArticles({ articles = [], currentId }) {
  const related = articles
    .filter((a) => a.id !== currentId)
    .slice(0, 3)

  if (!related.length) return null

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 border-t-2 border-editorial-text">
      <div className="flex items-center gap-4 mb-8">
        <h3 className="text-xs font-black tracking-wide uppercase text-editorial-text">你可能也感興趣</h3>
        <div className="h-px flex-1 bg-editorial-border" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {related.map((article) => {
          const { bg } = getTopicColor(article.topic)
          return (
            <Link
              key={article.id}
              href={`/articles/${article.id}`}
              className="group border border-editorial-border hover:border-editorial-text transition-colors overflow-hidden"
            >
              <ArticleVisual article={article} aspect="aspect-[16/9]" />
              <div className="p-4">
                <div className="h-0.5 w-6 mb-2" style={{ backgroundColor: bg }} />
                <TopicTag topic={article.topic} />
                <h4 className="font-black text-sm text-editorial-text leading-snug mt-2 line-clamp-2 group-hover:text-[#1B3A5C] transition-colors">
                  {article.title}
                </h4>
                {article.read_time_minutes && (
                  <div className="text-xs text-editorial-muted mt-2">{article.read_time_minutes} 分鐘閱讀</div>
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
