const DEFAULT_CONTENT_TYPE_MAP = {
  case_study: { label: '導入案例', short_label: '案例' },
  policy_analysis: { label: '政策解讀', short_label: '政策' },
  tech_deep_dive: { label: '技術深潛', short_label: '技術' },
  market_report: { label: '市場快報', short_label: '市場' },
  global_roundup: { label: '全球週報', short_label: '週報' },
  interview: { label: '人物觀點', short_label: '人物' },
}

export function getContentTypeMeta(input) {
  if (!input) return null
  if (typeof input === 'string') {
    const fallback = DEFAULT_CONTENT_TYPE_MAP[input]
    return fallback ? { id: input, ...fallback } : { id: input, label: input, short_label: input }
  }

  if (input.content_type_meta) return input.content_type_meta
  if (input.content_type) return getContentTypeMeta(input.content_type)
  return null
}

export function getContentTypeLabel(input) {
  const meta = getContentTypeMeta(input)
  return meta?.label || null
}

export function getContentTypeShortLabel(input) {
  const meta = getContentTypeMeta(input)
  return meta?.short_label || meta?.label || null
}

export function getContentTypeOptions(settings) {
  const items = Array.isArray(settings?.content_types) ? settings.content_types : []
  return items
    .filter((item) => item?.enabled !== false)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
}
