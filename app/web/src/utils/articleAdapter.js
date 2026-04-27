/**
 * Adapter: normalize backend article objects to frontend-friendly shape.
 *
 * Backend schema:
 *   id, title, source, source_type, url, trust_level, trust_score,
 *   topics (string[]), importance_score (0-10), summary, full_text, status
 *
 * Frontend shape (after adapt):
 *   + topic  (primary topic string, first of topics[])
 *   + source_url (alias of url)
 *   + content (alias of full_text)
 *   + importance_level ("high"|"medium"|"low" derived from importance_score)
 *   + created_date (fallback to today)
 */
export function adaptArticle(a) {
  if (!a) return null
  const score = a.importance_score ?? 5
  return {
    ...a,
    topic:           Array.isArray(a.topics) ? a.topics[0] : (a.topic || a.topics || ''),
    source_url:      a.source_url || a.url || '',
    content:         a.content || a.full_text || '',
    importance_level: score >= 8 ? 'high' : score >= 5 ? 'medium' : 'low',
    created_date:    a.created_date || a.published_at || new Date().toISOString(),
    is_featured:     a.is_featured ?? (score >= 9),
    read_time_minutes: a.read_time_minutes || Math.max(1, Math.ceil((a.full_text || a.content || '').length / 420)),
    hero_image_url:  a.hero_image_url || a.image_url || a.thumbnail_url || '',
    thumbnail_url:   a.thumbnail_url || a.image_url || a.hero_image_url || '',
    source_name:     a.source_name || a.source || '',
  }
}

export function adaptArticles(list) {
  if (!Array.isArray(list)) return []
  return list.map(adaptArticle)
}
