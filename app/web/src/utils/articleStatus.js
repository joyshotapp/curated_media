'use client'

export function getArticleReviewState(article) {
  if (article?.review_status) return article.review_status
  if (article?.status === 'published') return 'published'
  return article?.status || 'draft'
}

export function isArticlePublished(article) {
  return getArticleReviewState(article) === 'published'
}
