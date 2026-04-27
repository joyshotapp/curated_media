'use client'
import React, { useState, useEffect, useRef } from 'react'
import { getTopicColor } from '@/utils/topicColors'

export default function ArticleVisual({
  article,
  aspect = 'aspect-[16/10]',
  showCaption = false,
  className = '',
}) {
  // Hooks must be declared unconditionally — before any early returns
  const [aiImageUrl, setAiImageUrl] = useState(null)
  const [generating, setGenerating] = useState(false)
  const requestedRef                = useRef(false) // prevent double-fire in StrictMode

  const staticImageUrl = article
    ? (article.hero_image_url || article.image_url || article.thumbnail_url)
    : null
  const { bg } = getTopicColor(article?.topic)

  useEffect(() => {
    if (!article?.id || staticImageUrl || aiImageUrl || generating || requestedRef.current) return
    requestedRef.current = true
    setGenerating(true)
    fetch(`/api/article-image/${article.id}`, { method: 'POST' })
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.hero_image_url) setAiImageUrl(data.hero_image_url) })
      .catch(() => {})
      .finally(() => setGenerating(false))
  }, [article?.id, staticImageUrl, aiImageUrl, generating])

  if (!article) return null

  const displayUrl = staticImageUrl || aiImageUrl

  return (
    <figure className={className}>
      <div className={`relative overflow-hidden ${aspect}`}
        style={{ backgroundColor: displayUrl ? undefined : `${bg}18` }}>
        {displayUrl ? (
          <img
            src={displayUrl}
            alt={article.image_caption || article.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div
            className={`h-full w-full transition-opacity duration-700 ${generating ? 'animate-pulse opacity-60' : 'opacity-40'}`}
            style={{ background: `linear-gradient(135deg, ${bg}30 0%, ${bg}10 100%)` }}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
      </div>

      {showCaption && (article.image_caption || article.image_credit) && (
        <figcaption className="mt-2 text-xs leading-relaxed text-editorial-muted">
          {article.image_caption}
          {article.image_credit && (
            <span className="block text-[11px] uppercase tracking-wide opacity-70">
              {article.image_credit}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  )
}
